import { INPUTS, type Inputs } from './inputs';

/** Parse slider values from a query string, clamped to each slider's range. Missing or bad values use defaults. */
export function parseQuery(search: string, defaults: Inputs): Inputs {
  const q = new URLSearchParams(search);
  const out = { ...defaults };
  for (const key of Object.keys(defaults) as (keyof Inputs)[]) {
    const raw = q.get(key);
    if (raw === null) continue;
    if (typeof defaults[key] === 'boolean') {
      (out[key] as boolean) = raw === '1';
    } else {
      const def = INPUTS.find((d) => d.key === key);
      const n = Number(raw);
      if (raw.trim() === '' || !Number.isFinite(n) || !def || def.kind !== 'slider') continue;
      const snapped = Math.round(n / def.step) * def.step;
      (out[key] as number) = Math.min(def.max, Math.max(def.min, snapped));
    }
  }
  return out;
}

/** Query string holding only values that differ from the defaults ("" when all are default). */
export function buildQuery(x: Inputs, defaults: Inputs): string {
  const q = new URLSearchParams();
  for (const key of Object.keys(defaults) as (keyof Inputs)[]) {
    if (x[key] === defaults[key]) continue;
    q.set(key, typeof x[key] === 'boolean' ? (x[key] ? '1' : '0') : String(x[key]));
  }
  const s = q.toString();
  return s ? `?${s}` : '';
}

/** Full shareable link for a setup, based on the current page address. */
export function shareUrl(x: Inputs, defaults: Inputs): string {
  return `${window.location.origin}${window.location.pathname}${buildQuery(x, defaults)}`;
}

export function readUrl(defaults: Inputs): Inputs {
  return parseQuery(window.location.search, defaults);
}

export function writeUrl(x: Inputs, defaults: Inputs) {
  window.history.replaceState(null, '', buildQuery(x, defaults) || window.location.pathname);
}
