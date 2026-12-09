import { describe, expect, it } from 'vitest';
import { DEFAULTS, type Inputs } from './inputs';
import { buildQuery, parseQuery } from './url';

const ALL_IN: Inputs = {
  ...DEFAULTS, h: 8, s: 60, i: 0, d0: 1, P: 3000, n: 1, q: 4, f: 5, w: 20, c: 3, g: true, dw: true,
};

describe('share links', () => {
  it('defaults make a clean link with no query', () => {
    expect(buildQuery(DEFAULTS, DEFAULTS)).toBe('');
  });

  it('only changed values go in the link', () => {
    expect(buildQuery({ ...DEFAULTS, P: 2500, g: true }, DEFAULTS)).toBe('?P=2500&g=1');
  });

  it('a link round-trips back to the same setup', () => {
    expect(parseQuery(buildQuery(ALL_IN, DEFAULTS), DEFAULTS)).toEqual(ALL_IN);
  });

  it('bad or out-of-range values are clamped or ignored', () => {
    const x = parseQuery('?n=9&P=99999&h=4.3&w=abc&s=', DEFAULTS);
    expect(x.n).toBe(4);
    expect(x.P).toBe(5000);
    expect(x.h).toBe(4.5);
    expect(x.w).toBe(DEFAULTS.w);
    expect(x.s).toBe(DEFAULTS.s);
  });
});
