import type { Inputs } from './inputs';
import { buildQuery, parseQuery } from './url';

const KEY = 'break-odds:inputs:v1';

/** Saved sliders for this browser, validated like a link. Falls back to defaults. */
export function loadSaved(defaults: Inputs): Inputs {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw === null ? defaults : parseQuery(raw, defaults);
  } catch {
    return defaults;
  }
}

export function save(x: Inputs, defaults: Inputs) {
  try {
    window.localStorage.setItem(KEY, buildQuery(x, defaults));
  } catch {
    // Storage can be missing or blocked; the page works without it.
  }
}
