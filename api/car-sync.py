"""Car check, hourly or on request: POST /api/car-sync with the shared CRON_SECRET.

Reads the car through BYD's cloud and saves the latest reading. Read-only on
purpose: no control PIN is configured, and only read calls are used here.
If BYD refuses the sign-in, checks pause until the owner presses "Try again".
"""

import asyncio
import hmac
import json
import os
import time
from datetime import datetime, timedelta, timezone
from http.server import BaseHTTPRequestHandler

import aiohttp
from pybyd import BydApiError, BydAuthenticationError, BydClient, BydConfig, BydError, BydSessionExpiredError
from pybyd.session import Session

SERVER = "https://dilinkappoversea-no.byd.auto"  # BYD's Middle East/Africa server
# Frequent checks can drain the car's battery.
MIN_GAP = timedelta(minutes=20)
REFRESH_GAP = timedelta(minutes=5)  # someone pressed refresh; keep in step with app/api/car/route.ts
SESSION_HOURS = 11
DOORS = {
    "left_front_door": "front left door",
    "right_front_door": "front right door",
    "left_rear_door": "rear left door",
    "right_rear_door": "rear right door",
    "trunk_lid": "boot",
    "forehold": "bonnet",
}
WINDOWS = {
    "left_front_window": "front left window",
    "right_front_window": "front right window",
    "left_rear_window": "rear left window",
    "right_rear_window": "rear right window",
    "skylight": "sunroof",
}
WARNINGS = {
    "power_system": "power system",
    "eps": "power steering",
    "esp": "stability control",
    "abs_warning": "ABS brakes",
    "svs": "service soon",
    "srs": "airbags",
    "ect": "engine temperature",
    "tirepressure_system": "tyre pressure",
    "rapid_tire_leak": "tyre leaking",
}


def name(value):
    """Enum to plain word, or None when the car didn't say."""
    word = getattr(value, "name", None)
    return None if word in (None, "UNKNOWN", "UNAVAILABLE") else word.lower()


def is_open(data, parts):
    """Names of open parts, or None if the car reported none of them."""
    states = {label: name(getattr(data, field)) for field, label in parts.items()}
    if not any(states.values()):
        return None
    return [label for label, state in states.items() if state == "open"]


def within(value, low, high):
    """The number, or None when it is missing or one of BYD's "no data" values."""
    return value if value is not None and low <= value <= high else None


def to_reading(data, energy=None, air=None):
    total = getattr(energy, "cumulative_energy_consumption", None)
    running = name(getattr(air, "status", None)) or name(data.air_run_state)
    outside = within(getattr(air, "temp_out_car", None), -40, 60)
    inside_pm = within(getattr(air, "pm", None), 1, 999)
    outside_pm = within(getattr(air, "pm25_state_out_car", None), 1, 999)
    set_to = within(getattr(air, "main_setting_temp_new", None), 10, 40)
    if outside == 0 and running is None and not (inside_pm or outside_pm or set_to):
        outside = None  # an empty answer comes back as 0 degrees
    return {
        "battery": data.elec_percent,
        "fuel": data.oil_percent,
        "range_km": data.endurance_mileage,
        "electric_range_km": data.ev_endurance,
        "fuel_range_km": data.oil_endurance,
        "odometer_km": data.total_mileage,
        "power": name(data.vehicle_state),
        "charging": name(data.effective_charging_state),
        "charge_minutes_left": data.time_to_full_minutes if data.is_charging else None,
        "charge_kw": data.charge_power if data.is_charging else None,
        "locked": data.is_locked,
        "open_doors": is_open(data, DOORS),
        "open_windows": is_open(data, WINDOWS),
        "tyres": {
            "front_left": data.left_front_tire_pressure,
            "front_right": data.right_front_tire_pressure,
            "rear_left": data.left_rear_tire_pressure,
            "rear_right": data.right_rear_tire_pressure,
            "unit": name(data.tire_press_unit),
        },
        "warnings": [label for field, label in WARNINGS.items() if (getattr(data, field) or 0) > 0],
        "inside_temp": data.temp_in_car if data.temp_in_car is not None else getattr(air, "temp_in_car", None),
        "outside_temp": outside,
        "inside_pm25": inside_pm,
        "outside_pm25": outside_pm,
        "aircon_on": None if running is None else running == "on",
        "aircon_temp": set_to,
        "electric_use": getattr(total, "avg_ev_consumption", None),
        "electric_use_unit": getattr(total, "ev_unit", None) or None,
        "fuel_use": getattr(total, "avg_oil_consumption", None),
        "fuel_use_unit": getattr(total, "oil_unit", None) or None,
    }


class Store:
    """The few database calls this needs, through Supabase's REST API."""

    def __init__(self, http):
        self.http = http
        key = os.environ["SUPABASE_SERVICE_ROLE_KEY"]
        self.base = os.environ["NEXT_PUBLIC_SUPABASE_URL"].rstrip("/") + "/rest/v1/"
        self.headers = {"apikey": key, "Authorization": f"Bearer {key}"}

    async def call(self, method, table, params=None, body=None, prefer="return=representation"):
        async with self.http.request(
            method, self.base + table, params=params, json=body, headers={**self.headers, "Prefer": prefer}
        ) as r:
            if r.status >= 300:
                raise RuntimeError(f"database {method} {table}: {r.status}")
            text = await r.text()
            return json.loads(text) if text else []

    async def claim(self, now, gap):
        """Take the car if it is due, so overlapping runs can't both ask BYD."""
        rows = await self.call(
            "PATCH",
            "cars",
            {
                "paused": "is.false",
                "or": f"(tried_at.is.null,tried_at.lt.{(now - gap).strftime('%Y-%m-%dT%H:%M:%SZ')})",
                "select": "id,owner_id,location_on",
            },
            {"tried_at": now.isoformat()},
        )
        return rows[0] if rows else None

    async def update_car(self, car, values):
        await self.call("PATCH", "cars", {"id": f"eq.{car['id']}"}, values)

    async def load_session(self, car):
        rows = await self.call("GET", "car_sessions", {"car_id": f"eq.{car['id']}", "select": "session,created_at"})
        return rows[0] if rows else None

    async def save_session(self, car, session, now):
        await self.call(
            "POST", "car_sessions", None,
            {"car_id": car["id"], "session": session, "created_at": now.isoformat()},
            "resolution=merge-duplicates",
        )

    async def save_location(self, car, gps, now):
        still_on = await self.call("GET", "cars", {"id": f"eq.{car['id']}", "location_on": "is.true", "select": "id"})
        if still_on:
            await self.call(
                "POST", "car_locations", None,
                {
                    "car_id": car["id"], "owner_id": car["owner_id"], "latitude": gps.latitude,
                    "longitude": gps.longitude, "located_at": (gps.gps_timestamp or now).isoformat(),
                },
                "resolution=merge-duplicates",
            )


def restore_session(saved, now):
    age = (now - datetime.fromisoformat(saved["created_at"])).total_seconds()
    ttl = SESSION_HOURS * 3600
    if age >= ttl:
        return None
    return Session(**saved["session"], created_at=time.monotonic() - age, ttl=ttl)


async def check(store, make_client=BydClient, gap=MIN_GAP):
    now = datetime.now(timezone.utc)
    car = await store.claim(now, gap)
    if car is None:
        return {"checked": False}
    config = BydConfig(
        username=os.environ["BYD_USERNAME"],
        password=os.environ["BYD_PASSWORD"],
        base_url=SERVER,
        country_code="ZA",
        language="en",
        time_zone="Africa/Johannesburg",
        mqtt_enabled=False,
        session_ttl=SESSION_HOURS * 3600,
    )
    try:
        async with make_client(config) as client:
            saved = await store.load_session(car)
            before = restore_session(saved, now) if saved else None
            client._session = before
            vehicles = await client.get_vehicles()
            if client._session is not before and client._session is not None:
                s = client._session
                await store.save_session(
                    car,
                    {k: getattr(s, k) for k in ("user_id", "sign_token", "encry_token", "refresh_token")},
                    now,
                )
            if not vehicles:
                await store.update_car(car, {"problem": "The BYD account has no car shared with it."})
                return {"checked": True, "ok": False}
            vin = vehicles[0].vin
            data = await client.get_vehicle_realtime(vin, signal_retries=0)
            try:
                energy = await client.get_energy_consumption(vin)
            except BydApiError:
                energy = None  # nice to have
            try:
                air = await client.get_hvac_status(vin)
            except BydApiError:
                air = None  # nice to have
            await store.update_car(
                car, {"reading": to_reading(data, energy, air), "read_at": now.isoformat(), "problem": None}
            )
            if car["location_on"]:
                try:
                    gps = await client.get_gps_info(vin, signal_retries=0)
                    if gps.latitude is not None and gps.longitude is not None:
                        await store.save_location(car, gps, now)
                except BydApiError as e:
                    await store.update_car(car, {"problem": f"BYD did not give the location (code {e.code or 'none'})."})
            return {"checked": True, "ok": True}
    except BydSessionExpiredError as e:
        problem = {"problem": f"BYD ended the sign-in early (code {e.code or 'none'})."}
    except BydAuthenticationError as e:
        # Repeated refused sign-ins could lock the account, so stop here.
        problem = {"problem": f"BYD refused the sign-in (code {e.code or 'none'}).", "paused": True}
    except BydApiError as e:
        problem = {"problem": f"The car did not answer (code {e.code or 'none'}). It may be asleep or out of signal."}
    except (BydError, aiohttp.ClientError, asyncio.TimeoutError):
        problem = {"problem": "BYD’s service could not be reached."}
    await store.update_car(car, problem)
    return {"checked": True, "ok": False}


async def run(gap):
    async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=15)) as http:
        return await check(Store(http), gap=gap)


class handler(BaseHTTPRequestHandler):
    def reply(self, status, body):
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(json.dumps(body).encode())

    def do_POST(self):
        secret = os.environ.get("CRON_SECRET")
        if not secret or not os.environ.get("BYD_USERNAME") or not os.environ.get("BYD_PASSWORD"):
            return self.reply(503, {"error": "Not configured"})
        given = self.headers.get("Authorization") or ""
        if not hmac.compare_digest(given.encode(), f"Bearer {secret}".encode()):
            return self.reply(401, {"error": "Unauthorized"})
        try:
            gap = REFRESH_GAP if self.headers.get("X-Car-Refresh") == "1" else MIN_GAP
            self.reply(200, asyncio.run(run(gap)))
        except Exception as e:  # never log the message: it can hold account details
            print(f"[car-sync] {type(e).__name__}")
            self.reply(500, {"error": type(e).__name__})
