import { INPUTS, type Inputs } from './inputs';

/** Read slider values from the URL, falling back to defaults for anything missing or invalid. */
export function readUrl(defaults: Inputs): Inputs {
  const q = new URLSearchParams(window.location.search);
  const out = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof Inputs)[]) {
    const raw = q.get(key);
    if (raw === null) continue;
    if (typeof defaults[key] === 'boolean') {
      (out[key] as boolean) = raw === '1';
    } else {
      const def = INPUTS.find((d) => d.key === key);
      const n = Number(raw);
      if (!Number.isFinite(n) || !def || def.kind !== 'slider') continue;
      const snapped = Math.round(n / def.step) * def.step;
      (out[key] as number) = Math.min(def.max, Math.max(def.min, snapped));
    }
  }
  return out;
}

/** Write only values that differ from the defaults, so the default URL stays clean. */
export function writeUrl(x: Inputs, defaults: Inputs) {
  const q = new URLSearchParams();
  for (const key of Object.keys(defaults) as (keyof Inputs)[]) {
    if (x[key] === defaults[key]) continue;
    q.set(key, typeof x[key] === 'boolean' ? (x[key] ? '1' : '0') : String(x[key]));
  }
  const s = q.toString();
  window.history.replaceState(null, '', s ? `?${s}` : window.location.pathname);
}
