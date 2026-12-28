// The text of the My Car card on the glasses' Dashboard, made from exactly what GET /api/car answers.
// Written and tested in C:\\Apps\\CarGlasses (npm test there); the Home app keeps a copy. It has no imports and never throws.
// The glasses keep the last card until the next one, so it gives clock times, never "20 min ago".

export type CarCard = Record<'head' | `card${1 | 2 | 3 | 4 | 5 | 6 | 7}` | `open${1 | 2 | 3 | 4 | 5 | 6 | 7}`, string>;

/** Width of each letter on the lens, in pixels, rounded up. */
const WIDTH: Record<string, number> = {"0":12,"1":8,"2":12,"3":12,"4":13,"5":12,"6":12,"7":13,"8":12,"9":12," ":5,"!":4,"\"":6,"#":15,"$":13,"%":14,"&":16,"'":4,"(":7,")":7,"*":8,"+":10,",":5,"-":10,".":5,"/":8,":":4,";":5,"<":10,"=":10,">":10,"?":12,"@":17,"A":14,"B":12,"C":12,"D":12,"E":11,"F":11,"G":12,"H":12,"I":6,"J":9,"K":12,"L":10,"M":16,"N":12,"O":12,"P":12,"Q":12,"R":12,"S":12,"T":12,"U":12,"V":14,"W":16,"X":14,"Y":14,"Z":13,"[":7,"\\":8,"]":7,"^":10,"_":9,"`":4,"a":12,"b":11,"c":11,"d":11,"e":11,"f":10,"g":11,"h":11,"i":4,"j":7,"k":10,"l":4,"m":16,"n":11,"o":11,"p":11,"q":11,"r":8,"s":11,"t":8,"u":12,"v":12,"w":16,"x":12,"y":12,"z":10,"{":9,"|":4,"}":9,"~":16,"°":7,"á":12,"é":11,"ê":11,"ë":11,"í":6,"ï":8,"ó":11,"ö":11,"ú":12,"ü":12};
const WIDEST = Math.max(...Object.values(WIDTH));
const CARD_PX = 321;
const OPEN_PX = 528;
const ZONE = 'Africa/Johannesburg';
const NONE = '-';

const width = (s: string) => [...s].reduce((n, c) => n + (WIDTH[c] ?? WIDEST), 0);
function cut(text: string, px: number): string {
  if (width(text) <= px) return text;
  let kept = '';
  for (const c of text) {
    if (width(`${kept}${c}...`) > px) break;
    kept += c;
  }
  return `${kept.trimEnd()}...`;
}

const obj = (v: unknown): Record<string, unknown> => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const str = (v: unknown): string => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '');
const list = (v: unknown): string[] | null => (Array.isArray(v) ? v.map(str).filter(Boolean) : null);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const day = (t: number) => new Date(t).toLocaleDateString('en-ZA', { weekday: 'short', day: 'numeric', month: 'short', timeZone: ZONE });
/** "10:23" today, "Mon 10:23" in the last days, "4 Jan" before that. */
function when(t: number, now: number): string {
  const d = new Date(t);
  const time = d.toLocaleTimeString('en-ZA', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: ZONE });
  if (day(t) === day(now)) return time;
  if (Math.abs(now - t) < 5 * 86_400_000) return `${d.toLocaleDateString('en-ZA', { weekday: 'short', timeZone: ZONE })} ${time}`;
  return d.toLocaleDateString('en-ZA', { day: 'numeric', month: 'short', timeZone: ZONE });
}

function fields(head: string, card: string[], open: string[]): CarCard {
  const out: Record<string, string> = { head: cut(head, CARD_PX) };
  for (let i = 0; i < 7; i++) {
    out[`card${i + 1}`] = cut(card[i] ?? '', CARD_PX);
    out[`open${i + 1}`] = cut(open[i] ?? '', OPEN_PX);
  }
  return out as CarCard;
}

/** For a key that is missing, wrong or switched off. Send it with status 200: after an error the glasses would keep the last card. */
export const noKeyCard = (): CarCard => fields('My Car', ['Not connected'], ['Not connected. Put in a key in My Car on your phone.']);

/** `car` is what GET /api/car answers. */
export function carCard(car: unknown, now: number = Date.now()): CarCard {
  const c = obj(car);
  const name = str(c.name) || 'My Car';
  const at = Date.parse(str(c.read_at));
  const known = !Number.isNaN(at);
  const head = known ? `${name} at ${when(at, now)}${c.stale === true ? ', old' : ''}` : name;
  if (!c.reading) return fields(head, ['Not read yet'], ['The car has not been read yet']);
  const r = obj(c.reading);
  const t = obj(r.tyres);

  const pc = (v: unknown) => { const n = num(v); return n === null ? NONE : `${Math.round(n)}%`; };
  const km = (v: unknown) => { const n = num(v); return n === null ? NONE : `${Math.round(n)} km`; };
  const both = `Battery ${pc(r.battery)}   Fuel ${pc(r.fuel)}`;

  const left = num(r.charge_minutes_left);
  const kw = num(r.charge_kw);
  const charge = str(r.charging);
  // Only once the time has passed is it no longer true that it charges until then.
  const until = left !== null && known && at + left * 60_000 > now ? ` until ${when(at + left * 60_000, now)}` : '';
  const charging = charge === 'charging' ? `Charging${until}` : charge === 'waiting_for_schedule' ? 'Charging waits for its time' : charge === 'connected' ? 'Plugged in' : charge === 'not_charging' ? 'Not charging' : `Charging ${NONE}`;

  const doors = list(r.open_doors);
  const windows = list(r.open_windows);
  const ajar = [...(doors ?? []), ...(windows ?? [])];
  const on = r.power === 'on'; // then he is in it, and locks and doors are not mentioned
  const locks = on ? 'Car is on' : r.locked === true ? 'Locked' : r.locked === false ? 'Not locked' : `Locks ${NONE}`;
  const shut = on ? '' : ajar.length ? `Open: ${ajar.join(', ')}` : doors && windows ? 'All closed' : `Doors and windows ${NONE}`;
  const shortShut = on ? '' : ajar.length > 1 ? `Open: ${ajar[0]} and ${ajar.length - 1} more` : ajar.length ? shut : doors && windows ? 'All closed' : `Doors, windows ${NONE}`;

  const warnings = list(r.warnings);
  const many = warnings === null ? `Warnings ${NONE}` : warnings.length ? `${warnings.length} warning${warnings.length === 1 ? '' : 's'}` : 'No warnings';
  const bar = (v: unknown) => { const n = num(v); return n === null ? NONE : String(+n.toFixed(1)); };
  const unit = str(t.unit) === 'kpa' ? 'kPa' : str(t.unit);

  // Only what this car sends, and nothing at all from a reading of before these were added.
  const deg = (v: unknown) => { const n = num(v); return n === null ? NONE : `${Math.round(n)}°C`; };
  const set = num(r.aircon_temp);
  const air = [
    num(r.outside_temp) === null ? '' : `Outside ${deg(r.outside_temp)}`,
    r.aircon_on === true ? `Aircon on${set === null ? '' : ` at ${deg(set)}`}` : r.aircon_on === false ? 'Aircon off' : '',
  ].filter(Boolean);

  return fields(
    head,
    [both, `Range ${km(r.range_km)}`, charging, '', locks, shortShut, many],
    [
      `${both}   Range ${km(r.range_km)}`,
      `On battery ${km(r.electric_range_km)}   On fuel ${km(r.fuel_range_km)}`,
      charge === 'charging' && kw !== null ? `${charging}   ${+kw.toFixed(1)} kW` : charging,
      air.length ? [`Inside ${deg(r.inside_temp)}`, ...air].join('   ') : '',
      [locks, shut].filter(Boolean).join('   '),
      `Tyres front ${bar(t.front_left)}, ${bar(t.front_right)}   rear ${bar(t.rear_left)}, ${bar(t.rear_right)} ${unit}`.trimEnd(),
      warnings?.length ? `${many}: ${warnings.map(cap).join(', ')}` : many,
    ],
  );
}
