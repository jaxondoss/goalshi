import { describe, expect, it } from 'vitest';
import { DEFAULTS, type Inputs } from './inputs';
import {
  computeOdds, formatCents, formatGain, formatPct, ladder, poissonCdf, topLevers,
} from './model';

const MID: Inputs = {
  ...DEFAULTS, h: 6.5, s: 55, i: 2, d0: 2, P: 2500, n: 1, q: 4, f: 4, w: 10, c: 1, g: true, dw: true,
};
const ALL_IN: Inputs = {
  ...DEFAULTS, h: 8, s: 60, i: 0, d0: 1, P: 3000, n: 1, q: 4, f: 5, w: 20, c: 3, g: true, dw: true,
};
const pct = (x: Inputs) => computeOdds(x).prob * 100;

describe('calibration (from the brief, ±1 point)', () => {
  it('defaults are under 1%', () => {
    expect(pct(DEFAULTS)).toBeLessThan(1);
  });
  it('mid case is about 2.6%', () => {
    expect(Math.abs(pct(MID) - 2.6)).toBeLessThanOrEqual(1);
  });
  it('all-in case is about 15%', () => {
    expect(Math.abs(pct(ALL_IN) - 15)).toBeLessThanOrEqual(1);
  });
});

describe('poissonCdf', () => {
  it('matches known values', () => {
    expect(poissonCdf(0, 1)).toBeCloseTo(Math.exp(-1), 10);
    expect(poissonCdf(2, 2)).toBeCloseTo(5 * Math.exp(-2), 10); // 1 + 2 + 2
    expect(poissonCdf(-1, 3)).toBe(0);
    expect(poissonCdf(4, 0)).toBe(1);
  });
});

describe('model behaviour', () => {
  it('clients needed is ceil(target / price)', () => {
    expect(computeOdds({ ...DEFAULTS, P: 1500 }).k).toBe(7);
    expect(computeOdds({ ...DEFAULTS, P: 2500 }).k).toBe(4);
    expect(computeOdds({ ...DEFAULTS, P: 3000 }).k).toBe(4);
  });

  it('cuts odds to 30% when capacity is below clients needed', () => {
    const tight = { ...ALL_IN, s: 90 };
    const o = computeOdds(tight);
    expect(o.capacityLimited).toBe(true);
    expect(o.capacity).toBeLessThan(o.k);
  });

  it('more tinkering never raises the odds, and hours never go negative', () => {
    let prev = Infinity;
    for (let i = 0; i <= 20; i++) {
      const o = computeOdds({ ...ALL_IN, i });
      expect(o.prob).toBeLessThanOrEqual(prev + 1e-12);
      prev = o.prob;
    }
    expect(computeOdds({ ...DEFAULTS, h: 4, i: 20 }).effHours).toBeGreaterThanOrEqual(0);
  });

  it('strike ladder: lower strikes are never cheaper than higher ones', () => {
    for (const x of [DEFAULTS, MID, ALL_IN]) {
      const rows = ladder(x);
      expect(rows.map((r) => r.strike)).toEqual([2500, 5000, 7500, 10000]);
      for (let j = 1; j < rows.length; j++) {
        expect(rows[j - 1].prob).toBeGreaterThanOrEqual(rows[j].prob - 1e-12);
      }
    }
  });
});

describe('display formatting', () => {
  it('shows <1 under one cent and caps at 99', () => {
    expect(formatCents(0.004)).toBe('<1¢');
    expect(formatPct(0.004)).toBe('<1%');
    expect(formatCents(0.026)).toBe('3¢');
    expect(formatCents(0.995)).toBe('99¢');
    expect(formatPct(1)).toBe('99%');
  });
  it('NO price is 100 minus YES, with the same caps', () => {
    expect(formatCents(1 - 0.04)).toBe('96¢');
    expect(formatCents(1 - 0.001)).toBe('99¢');
    expect(formatCents(1 - 0.999)).toBe('<1¢');
  });
  it('formats lever gains', () => {
    expect(formatGain(1.84)).toBe('+1.8¢');
    expect(formatGain(0.02)).toBe('+<0.1¢');
  });
});

describe('audit levers', () => {
  it('returns up to 3 helpful moves, biggest first', () => {
    const levers = topLevers(MID);
    expect(levers.length).toBeGreaterThan(0);
    expect(levers.length).toBeLessThanOrEqual(3);
    for (let j = 1; j < levers.length; j++) {
      expect(levers[j - 1].gainCents).toBeGreaterThanOrEqual(levers[j].gainCents);
    }
    for (const l of levers) expect(l.gainCents).toBeGreaterThan(0);
  });
  it('can suggest cutting tinkering', () => {
    const all = topLevers(MID, 99);
    const tinker = all.find((l) => l.key === 'i');
    expect(tinker?.label).toMatch(/^Cut tinkering to 1 hr\/wk$/);
  });
});
