"""Run: python tests/python/test_car_sync.py (needs requirements.txt installed)."""

import asyncio
import importlib.util
import json
import os
import pathlib
import types
import unittest
from datetime import datetime, timedelta, timezone

from pybyd import BydApiError, BydAuthenticationError
from pybyd.models.hvac import HvacStatus
from pybyd.models.realtime import VehicleRealtimeData
from pybyd.session import Session

path = pathlib.Path(__file__).parents[2] / "api" / "car-sync.py"
spec = importlib.util.spec_from_file_location("car_sync", path)
car_sync = importlib.util.module_from_spec(spec)
spec.loader.exec_module(car_sync)
os.environ.update(BYD_USERNAME="a@b.c", BYD_PASSWORD="secretpw")


class FakeStore:
    def __init__(self, due=True, location_on=False, saved=None):
        self.car = {"id": "car", "owner_id": "me", "location_on": location_on} if due else None
        self.saved, self.updates, self.sessions, self.places = saved, [], [], []

    async def claim(self, now, gap): return self.car
    async def update_car(self, car, values): self.updates.append(values)
    async def load_session(self, car): return self.saved
    async def save_session(self, car, session, now): self.sessions.append(session)
    async def save_location(self, car, gps, now): self.places.append((gps.latitude, gps.longitude))


def client(log, fail=None, air=None):
    class Fake:
        def __init__(self, config):
            assert config.control_pin is None and not config.mqtt_enabled
            self._session = None
        async def __aenter__(self): return self
        async def __aexit__(self, *a): pass
        async def get_vehicles(self):
            if self._session is None:
                log.append("login")
                if fail: raise fail
                self._session = Session(user_id="u", sign_token="s", encry_token="e", refresh_token="r")
            return [types.SimpleNamespace(vin="SECRETVIN")]
        async def get_vehicle_realtime(self, vin, **k):
            log.append("read")
            return VehicleRealtimeData.model_validate({"elecPercent": 60, "oilPercent": 50, "leftFrontDoor": 0, "trunkLid": 1, "leftFrontDoorLock": 2, "abs": 1})
        async def get_energy_consumption(self, vin): raise BydApiError("no", code="1")
        async def get_hvac_status(self, vin):
            if air is None: raise BydApiError("not supported", code="1")
            return HvacStatus.model_validate(air)
        async def get_gps_info(self, vin, **k):
            log.append("gps")
            return types.SimpleNamespace(latitude=-1.5, longitude=2.5, gps_timestamp=None)
    return Fake


def run(store, log, fail=None, air=None):
    return asyncio.run(car_sync.check(store, client(log, fail, air)))


class CarSync(unittest.TestCase):
    def test_saves_a_reading_without_the_vin(self):
        store, log = FakeStore(), []
        self.assertEqual(run(store, log), {"checked": True, "ok": True})
        reading = store.updates[0]["reading"]
        self.assertEqual((reading["battery"], reading["fuel"], reading["locked"]), (60, 50, True))
        self.assertEqual(reading["open_doors"], ["boot"])
        self.assertIsNone(reading["open_windows"])  # not reported is not the same as closed
        self.assertNotIn("SECRETVIN", json.dumps(store.updates))
        self.assertEqual(log, ["login", "read"])  # location is off, so it is never asked for

    def test_aircon_and_air(self):
        keys = ("outside_temp", "inside_pm25", "outside_pm25", "aircon_on", "aircon_temp")
        def read(air):
            store = FakeStore()
            self.assertEqual(run(store, [], air=air), {"checked": True, "ok": True})
            return tuple(store.updates[0]["reading"][k] for k in keys)
        sent = {"tempOutCar": 24, "pm": 12, "pm25StateOutCar": 30, "status": 1, "mainSettingTempNew": 21.5}
        self.assertEqual(read({"statusNow": sent}), (24, 12, 30, True, 21.5))
        self.assertFalse(read({"statusNow": {**sent, "status": 2}})[3])
        # BYD's "no data" values, and a car that doesn't support this, are blank rather than wrong.
        none = {"tempOutCar": -129, "pm": -1, "pm25StateOutCar": 0, "status": -1, "mainSettingTempNew": 0}
        self.assertEqual(read({"statusNow": none}), (None,) * 5)
        self.assertEqual(read(None), (None,) * 5)
        # An otherwise empty answer reports 0 degrees; with real values beside it, 0 is a cold day.
        self.assertEqual(read({"statusNow": {"tempOutCar": 0}}), (None,) * 5)
        self.assertEqual(read({"statusNow": {**sent, "tempOutCar": 0}})[0], 0)

    def test_location_only_when_switched_on(self):
        store, log = FakeStore(location_on=True), []
        run(store, log)
        self.assertEqual(store.places, [(-1.5, 2.5)])

    def test_reuses_a_recent_sign_in(self):
        tokens = {"user_id": "u", "sign_token": "s", "encry_token": "e", "refresh_token": "r"}
        at = lambda hours: (datetime.now(timezone.utc) - timedelta(hours=hours)).isoformat()
        fresh, log = FakeStore(saved={"session": tokens, "created_at": at(3)}), []
        run(fresh, log)
        self.assertNotIn("login", log)
        self.assertEqual(fresh.sessions, [])
        old, log = FakeStore(saved={"session": tokens, "created_at": at(12)}), []
        run(old, log)
        self.assertIn("login", log)
        self.assertEqual(len(old.sessions), 1)

    def test_refused_sign_in_pauses_after_one_try(self):
        store, log = FakeStore(), []
        run(store, log, BydAuthenticationError("Login failed a@b.c", code="1033"))
        self.assertEqual(log, ["login"])
        self.assertEqual(store.updates, [{"problem": "BYD refused the sign-in (code 1033).", "paused": True}])

    def test_car_asleep_does_not_pause(self):
        store = FakeStore()
        run(store, [], BydApiError("busy", code="1008"))
        self.assertNotIn("paused", store.updates[0])

    def test_not_due_never_contacts_byd(self):
        log = []
        self.assertEqual(run(FakeStore(due=False), log), {"checked": False})
        self.assertEqual(log, [])

    def test_refresh_may_ask_sooner_than_the_hourly_check(self):
        asked = []
        class Db(car_sync.Store):
            def __init__(self): pass
            async def call(self, method, table, params=None, body=None, prefer=None):
                asked.append(params["or"]); return []
        now = datetime(2027, 1, 10, 12, 0, tzinfo=timezone.utc)
        for gap in (car_sync.MIN_GAP, car_sync.REFRESH_GAP):
            asyncio.run(Db().claim(now, gap))
        self.assertIn("2027-01-10T11:40:00Z", asked[0])
        self.assertIn("2027-01-10T11:55:00Z", asked[1])

    def test_no_control_calls_in_the_source(self):
        source = path.read_text(encoding="utf-8")
        for word in ("unlock(", ".lock", "start_climate", "open_trunk", "control_pin=", "verify_command", "_windows("):
            self.assertNotIn(word, source)


if __name__ == "__main__":
    unittest.main()
