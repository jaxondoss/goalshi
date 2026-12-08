// The odds model. Pure functions only, no React.
import { INPUTS, type Inputs } from './inputs';

export const TARGET = 10000;
export const STRIKES = [2500, 5000, 7500, 10000];

const HOLIDAY = 0.75; // Dec 20 to Jan 2 buyers go quiet
const NICHE_MULT: Record<number, number> = { 1: 1.6, 2: 1.25, 3: 1.0, 4: 0.75 };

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
  const effHours = Math.max(0, x.h - x.i / 7);
  const sellHrs = effHours * s * D * HOLIDAY;
  const minPerTouch = 1 + x.q;
  const touches = (sellHrs * 60 * 0.7) / minPerTouch;
  const contacts = touches / (1 + 0.3 * (x.f - 1));

  const nicheMult = NICHE_MULT[x.n] ?? 1;
  const persMult = 0.5 + 0.2 * x.q;
  const fuMult = Math.min(1.3, 0.55 + 0.15 * x.f);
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
  const capacity = Math.floor((effHours * (1 - s) * D) / (6 + P / 500));
  let prob = 1 - poissonCdf(k - 1, lambda);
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
  gainCents: number;
};

const roundToStep = (v: number, step: number) => Math.round(v / step) * step;

/**
 * For each input, try one step in each direction (toggles flip) and keep the
 * better move. Returns moves that help, biggest gain first.
 */
export function topLevers(x: Inputs, limit = 3, target = TARGET): Lever[] {
  const base = computeOdds(x, target).prob;
  const best: Lever[] = [];

  for (const def of INPUTS) {
    const candidates: { next: Inputs; label: string }[] = [];
    if (def.kind === 'toggle') {
      const on = !x[def.key];
      candidates.push({ next: { ...x, [def.key]: on }, label: def.move(on) });
    } else {
      const cur = x[def.key];
      for (const up of [true, false]) {
        const v = roundToStep(cur + (up ? def.step : -def.step), def.step);
        if (v < def.min || v > def.max) continue;
        candidates.push({ next: { ...x, [def.key]: v }, label: def.move(v, up) });
      }
    }

    let pick: Lever | null = null;
    for (const c of candidates) {
      const gainCents = (computeOdds(c.next, target).prob - base) * 100;
      if (!pick || gainCents > pick.gainCents) {
        pick = { key: def.key, label: c.label, next: c.next, gainCents };
      }
    }
    if (pick && pick.gainCents > 1e-6) best.push(pick);
  }

  return best.sort((a, b) => b.gainCents - a.gainCents).slice(0, limit);
}

export function formatGain(cents: number): string {
  if (cents >= 0.1) return `+${cents.toFixed(1)}¢`;
  return '+<0.1¢';
}
