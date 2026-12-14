// The odds model. Pure functions only, no React.
import { INPUTS, type Inputs } from './inputs';

export const TARGET = 10000;
export const STRIKES = [2500, 5000, 7500, 10000];

const HOLIDAY = 0.75; // Dec 20 to Jan 2 buyers go quiet
const NICHE_MULT: Record<number, number> = { 1: 1.6, 2: 1.25, 3: 1.0, 4: 0.75 };
// Assumed booking multipliers per contact, ordered by level starting at 1.
// Keep the calibrated levels (3 and above). Short sequences and generic
// messages lose more replies per contact than the old linear extrapolation.
const PERSONALIZATION = [0.4, 0.75, 1.1, 1.3, 1.5];
const TOUCHES = [0.5, 0.75, 1, 1.15, 1.3, 1.3];

/** P(X <= k) for X ~ Poisson(lambda). */
export function poissonCdf(k: number, lambda: number): number {
  if (k < 0) return 0;
  if (lambda <= 0) return 1;
  let term = Math.exp(-lambda);
  let sum = term;
  for (let i = 1; i <= k; i++) {
    term *= lambda / i;
    sum += term;
  }
  return Math.min(1, sum);
}

/** P(X >= k). Sum the small upper tail directly to avoid subtracting near-equals. */
function poissonAtLeast(k: number, lambda: number): number {
  if (k <= 0) return 1;
  if (lambda <= 0) return 0;
  if (k <= lambda) return 1 - poissonCdf(k - 1, lambda);
  let term = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) term *= lambda / i;
  let sum = term;
  for (let i = k + 1; term > Number.EPSILON * sum; i++) {
    term *= lambda / i;
    sum += term;
  }
  return sum;
}

export type Odds = {
  prob: number; // 0..1
  lambda: number; // expected closes inside the window
  k: number; // clients needed
  capacity: number; // clients you can onboard
  meetings: number;
  coldMeetings: number;
  warmMeetings: number;
  closeRate: number;
  contacts: number;
  effHours: number;
  expectedMRR: number;
  capacityLimited: boolean;
};

export function computeOdds(x: Inputs, target = TARGET): Odds {
  const s = x.s / 100;
  const D = 32 - x.d0;
  const weeklyHours = Math.max(0, 7 * x.h - x.i);
  const effHours = weeklyHours / 7;
  const sellHrs = effHours * s * D * HOLIDAY;
  const minPerTouch = 1 + x.q;
  const touches = (sellHrs * 60 * 0.7) / minPerTouch;
  const contacts = touches / (1 + 0.3 * (x.f - 1));

  const nicheMult = NICHE_MULT[x.n] ?? 1;
  const persMult = PERSONALIZATION[x.q - 1];
  const fuMult = TOUCHES[x.f - 1];
  const domMult = x.dw ? 1.0 : 0.6;

  const coldMeetings = contacts * 0.006 * nicheMult * persMult * fuMult * domMult;
  const warmMeetings = x.w * 0.4;
  const meetings = coldMeetings + warmMeetings;

  const P = x.P;
  const priceFactor =
    P <= 2000 ? Math.pow(1500 / P, 0.6) : Math.pow(1500 / 2000, 0.6) * Math.pow(2000 / P, 1.1);
  const closeRate = Math.min(0.6, (0.2 + 0.05 * x.c + 0.04 * (x.g ? 1 : 0)) * priceFactor);
  const lambda = meetings * closeRate * 0.65;

  const k = Math.ceil(target / P);
  // Divide only at the end. For example, 1 - 0.8 can turn 4 slots into 3.999...
  const capacity = Math.floor((weeklyHours * (100 - x.s) * D) / (7 * 100 * (6 + P / 500)));
  let prob = poissonAtLeast(k, lambda);
  const capacityLimited = capacity < k;
  if (capacityLimited) prob *= 0.3;

  return {
    prob: Math.max(0, Math.min(1, prob)),
    lambda,
    k,
    capacity,
    meetings,
    coldMeetings,
    warmMeetings,
    closeRate,
    contacts,
    effHours,
    expectedMRR: lambda * P,
    capacityLimited,
  };
}

export type StrikeRow = { strike: number; prob: number; k: number };

export function ladder(x: Inputs): StrikeRow[] {
  return STRIKES.map((strike) => {
    const o = computeOdds(x, strike);
    return { strike, prob: o.prob, k: o.k };
  });
}

/** Cents with market display rules: "<1¢" under 1, capped at 99. */
export function formatCents(prob: number): string {
  const c = prob * 100;
  if (c < 1) return '<1¢';
  if (c > 99) return '99¢';
  return `${Math.round(c)}¢`;
}

export function formatPct(prob: number): string {
  const c = prob * 100;
  if (c < 1) return '<1%';
  if (c > 99) return '99%';
  return `${Math.round(c)}%`;
}

export type Lever = {
  key: keyof Inputs;
  label: string;
  next: Inputs;
  result: Odds;
  gainCents: number; // Legacy name, measured in percentage points.
};

export type Scope = 'step' | 'range';
const shortfall = (o: Odds) => Math.max(0, o.k - o.capacity);

/**
 * Compare one input at a time, either one step away or across its whole range.
 * A suggestion may not introduce or increase an onboarding shortfall.
 */
export function topLevers(x: Inputs, limit = 3, target = TARGET, scope: Scope = 'step'): Lever[] {
  const base = computeOdds(x, target);
  const best: Lever[] = [];

  for (const def of INPUTS) {
    let pick: Lever | undefined;
    function consider(next: Inputs, label: string) {
      const result = computeOdds(next, target);
      if (shortfall(result) > shortfall(base)) return;
      // Ignore floating-point ties without filtering out genuinely small gains.
      const previous = pick?.result.prob ?? base.prob;
      if (result.prob <= previous * (1 + 1e-12)) return;
      pick = { key: def.key, label, next, result, gainCents: (result.prob - base.prob) * 100 };
    }
    if (def.kind === 'toggle') {
      const on = !x[def.key];
      consider({ ...x, [def.key]: on }, def.move(on));
    } else {
      const cur = x[def.key];
      const min = scope === 'step' ? Math.max(def.min, cur - def.step) : def.min;
      const max = scope === 'step' ? Math.min(def.max, cur + def.step) : def.max;
      for (let v = min; v <= max; v += def.step) {
        if (v !== cur) consider({ ...x, [def.key]: v }, def.move(v, v > cur));
      }
    }
    if (pick) best.push(pick);
  }

  return best.sort((a, b) => b.gainCents - a.gainCents).slice(0, limit);
}

export function formatGain(cents: number): string {
  if (cents >= 0.1) return `+${cents.toFixed(1)}¢`;
  return '+<0.1¢';
}
