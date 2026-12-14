import { describe, expect, it } from 'vitest';
import { DEFAULTS, INPUTS, type Inputs } from './inputs';
import { computeOdds, ladder, poissonCdf, STRIKES, TARGET, topLevers, type Odds } from './model';

const MID: Inputs = {
  P: 2500, n: 1, g: true, q: 4, f: 4, w: 10, dw: true, h: 6.5, s: 55, i: 2, d0: 2, c: 1,
};
const FULL: Inputs = { ...MID, P: 3000, f: 5, w: 20, h: 8, s: 60, i: 0, d0: 1, c: 3 };
const TIGHT: Inputs = { ...DEFAULTS, P: 500, n: 4, w: 0, h: 4, s: 10, i: 20, d0: 10, c: 0 };
const plans = [DEFAULTS, MID, FULL, TIGHT];
const short = (o: Odds) => Math.max(0, o.k - o.capacity);

describe('sales funnel audit', () => {
  it('preserves the three reference estimates while correcting low-effort outreach', () => {
    [0.000138188947, 2.588102959, 14.952272756].forEach((pct, i) => {
      expect(100 * computeOdds(plans[i]).prob).toBeCloseTo(pct, 8);
    });
  });

  it.each(['q', 'f'] as const)('balances replies against time spent on %s', (key) => {
    const levels = Array.from({ length: key === 'q' ? 5 : 6 }, (_, i) =>
      computeOdds({ ...DEFAULTS, [key]: i + 1 }));
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i].contacts).toBeLessThan(levels[i - 1].contacts);
      expect(levels[i].warmMeetings).toBe(levels[0].warmMeetings);
      if (i < 3) expect(levels[i].coldMeetings).toBeGreaterThan(levels[i - 1].coldMeetings);
      else expect(levels[i].coldMeetings).toBeLessThan(levels[i - 1].coldMeetings);
    }
  });

  it('counts exactly 48 delivery hours as four 12-hour slots, without a false penalty', () => {
    const exact = computeOdds({ ...FULL, d0: 2, s: 80 });
    expect(exact.capacity).toBe(4);
    expect(exact.capacityLimited).toBe(false);
    expect(exact.prob).toBeCloseTo(1 - poissonCdf(3, exact.lambda), 12);
    const below = computeOdds({ ...FULL, d0: 2, s: 85 });
    expect(below.capacity).toBe(3);
    expect(below.prob).toBeCloseTo(0.3 * (1 - poissonCdf(3, below.lambda)), 12);
  });

  it('keeps tiny probabilities distinct and still finds improvements', () => {
    const base = computeOdds(TIGHT);
    expect(base.prob).toBeGreaterThan(0);
    expect(base.prob).toBeLessThan(1e-50);
    expect(topLevers(TIGHT)[0].key).toBe('w');
    expect(computeOdds({ ...TIGHT, w: 1 }).prob).toBeGreaterThan(base.prob);
  });

  it('finds price thresholds beyond one step and exposes the expected revenue tradeoff', () => {
    expect(topLevers(MID, 12).some((l) => l.key === 'P')).toBe(false);
    const best = topLevers(MID, 3, TARGET, 'range')[0];
    expect(best.next.P).toBe(5000);
    expect(best.result.k).toBe(2);
    expect(best.result.expectedMRR).toBeLessThan(computeOdds(MID).expectedMRR);
    expect(best.gainCents).toBeCloseTo(6.86, 2);
  });

  it('avoids high sales allocations that leave too little time for delivery', () => {
    const sale = topLevers(DEFAULTS, 12, TARGET, 'range').find((l) => l.key === 's');
    expect(sale?.next.s).toBe(50);
    expect(sale?.result.capacity).toBe(7);
    expect(computeOdds({ ...DEFAULTS, s: 90 }).prob).toBeGreaterThan(sale!.result.prob);
  });

  it('checks every allowed value, ranks feasible changes, and keeps all targets ordered', () => {
    for (const x of plans) {
      for (const target of STRIKES) {
        const base = computeOdds(x, target);
        const picks = topLevers(x, INPUTS.length, target, 'range');
        expect(new Set(picks.map((l) => l.key)).size).toBe(picks.length);
        picks.forEach((l, i) => {
          expect(l.next).toEqual({ ...x, [l.key]: l.next[l.key] });
          expect(l.result).toEqual(computeOdds(l.next, target));
          expect(l.gainCents).toBe((l.result.prob - base.prob) * 100);
          expect(l.gainCents).toBeGreaterThan(0);
          expect(short(l.result)).toBeLessThanOrEqual(short(base));
          if (i) expect(l.gainCents).toBeLessThanOrEqual(picks[i - 1].gainCents);
        });
        for (const d of INPUTS) {
          const values = d.kind === 'toggle' ? [true, false] :
            Array.from({ length: 1 + (d.max - d.min) / d.step }, (_, i) => d.min + i * d.step);
          const best = picks.find((l) => l.key === d.key)?.result ?? base;
          for (const v of values) {
            const next = { ...x, [d.key]: v };
            const o = computeOdds(next, target);
            expect(o.prob).toBeGreaterThan(0);
            expect(o.prob).toBeLessThanOrEqual(1);
            if (short(o) <= short(base)) expect(o.prob).toBeLessThanOrEqual(best.prob * (1 + 1e-12));
            if (target === TARGET) {
              const rows = ladder(next);
              rows.slice(1).forEach((r, i) => expect(r.prob).toBeLessThanOrEqual(rows[i].prob));
            }
          }
        }
      }
    }
  });
});
