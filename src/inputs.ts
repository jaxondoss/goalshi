// Slider and toggle definitions. Values are stored in "display units"
// (selling share is 40 for 40%), and the model converts.

export type Inputs = {
  P: number; // price per client, $/mo
  n: number; // niche focus 1..4
  g: boolean; // risk-reversal guarantee
  q: number; // personalization 1..5
  f: number; // follow-up touches 1..6
  w: number; // warm leads / referrals
  dw: boolean; // sending domains already warmed
  h: number; // hours per day
  s: number; // share of hours on selling, percent 10..90
  i: number; // infra / tinkering hours per week
  d0: number; // day outreach starts
  c: number; // case studies with results
};

export type Group = 'Offer' | 'Outreach' | 'Time' | 'Proof';

type Base<K extends keyof Inputs> = {
  key: K;
  group: Group;
  label: string;
  why: string;
};

export type SliderDef = Base<Exclude<keyof Inputs, 'g' | 'dw'>> & {
  kind: 'slider';
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  /** Short phrase for the audit panel, e.g. "Raise price to $2,500". */
  move: (v: number, up: boolean) => string;
};

export type ToggleDef = Base<'g' | 'dw'> & {
  kind: 'toggle';
  move: (on: boolean) => string;
};

export type InputDef = SliderDef | ToggleDef;

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});
export const formatUSD = (v: number) => usd.format(v);

export const NICHE_LABELS: Record<number, string> = {
  1: 'One narrow niche',
  2: 'One broad niche',
  3: 'Two niches',
  4: 'Scattered',
};

const hrs = (v: number) => `${v} ${v === 1 ? 'hr' : 'hrs'}`;

export const INPUTS: InputDef[] = [
  {
    kind: 'slider', key: 'P', group: 'Offer', label: 'Price per client',
    why: 'Higher price means fewer clients to reach $10k, but each one is harder to close.',
    min: 500, max: 5000, step: 250,
    format: (v) => `${formatUSD(v)}/mo`,
    move: (v, up) => `${up ? 'Raise' : 'Lower'} price to ${formatUSD(v)}`,
  },
  {
    kind: 'slider', key: 'n', group: 'Offer', label: 'Niche focus',
    why: 'A narrow niche makes every message land harder and referrals travel further.',
    min: 1, max: 4, step: 1,
    format: (v) => NICHE_LABELS[v],
    move: (v) => `Focus on ${NICHE_LABELS[v].toLowerCase()}`,
  },
  {
    kind: 'toggle', key: 'g', group: 'Offer', label: 'Risk-reversal guarantee',
    why: 'Taking the risk off the buyer lifts close rate on the calls you do get.',
    move: (on) => (on ? 'Add a guarantee' : 'Drop the guarantee'),
  },
  {
    kind: 'slider', key: 'q', group: 'Outreach', label: 'Personalization level',
    why: 'Better messages get more replies, but each one takes longer to write.',
    min: 1, max: 5, step: 1,
    format: (v) => `${v} of 5`,
    move: (v, up) => `${up ? 'Raise' : 'Lower'} personalization to ${v}`,
  },
  {
    kind: 'slider', key: 'f', group: 'Outreach', label: 'Follow-up touches per lead',
    why: 'Most replies come after the second or third touch. Past five it stops helping.',
    min: 1, max: 6, step: 1,
    format: (v) => `${v} ${v === 1 ? 'touch' : 'touches'}`,
    move: (v, up) => `${up ? 'Raise' : 'Cut'} follow-ups to ${v}`,
  },
  {
    kind: 'slider', key: 'w', group: 'Outreach', label: 'Warm leads and referrals',
    why: 'Hoku and past contacts book calls at about 40%. Cold email books well under 1%.',
    min: 0, max: 20, step: 1,
    format: (v) => `${v} ${v === 1 ? 'lead' : 'leads'}`,
    move: (v, up) => `${up ? 'Get' : 'Drop to'} ${v} warm ${v === 1 ? 'lead' : 'leads'}`,
  },
  {
    kind: 'toggle', key: 'dw', group: 'Outreach', label: 'Sending domains already warmed',
    why: 'New domains need about two weeks of warmup before cold email lands in inboxes.',
    move: (on) => (on ? 'Use warmed domains' : 'Switch to cold domains'),
  },
  {
    kind: 'slider', key: 'h', group: 'Time', label: 'Hours per day',
    why: 'Total working time. Tinkering and delivery both come out of it.',
    min: 4, max: 9, step: 0.5,
    format: (v) => `${hrs(v)}/day`,
    move: (v, up) => `${up ? 'Work' : 'Drop to'} ${hrs(v)} a day`,
  },
  {
    kind: 'slider', key: 's', group: 'Time', label: 'Share of hours on selling',
    why: 'Selling makes meetings. The rest is onboarding capacity for the clients you win.',
    min: 10, max: 90, step: 5,
    format: (v) => `${v}%`,
    move: (v, up) => `${up ? 'Sell' : 'Sell only'} ${v}% of the time`,
  },
  {
    kind: 'slider', key: 'i', group: 'Time', label: 'Infra and tinkering hours per week',
    why: 'Clients buy outcomes, not a local GPU. Every hour here comes off selling.',
    min: 0, max: 20, step: 1,
    format: (v) => `${hrs(v)}/wk`,
    move: (v, up) => `${up ? 'Raise' : 'Cut'} tinkering to ${hrs(v)}/wk`,
  },
  {
    kind: 'slider', key: 'd0', group: 'Time', label: 'Day outreach starts',
    why: 'Every day you wait is a selling day gone. The rule is Day 3 at the latest.',
    min: 1, max: 10, step: 1,
    format: (v) => `Day ${v}`,
    move: (v) => `Start outreach on Day ${v}`,
  },
  {
    kind: 'slider', key: 'c', group: 'Proof', label: 'Case studies with results',
    why: 'Real results with numbers raise close rate on every call.',
    min: 0, max: 3, step: 1,
    format: (v) => `${v} ${v === 1 ? 'case study' : 'case studies'}`,
    move: (v, up) => `${up ? 'Publish' : 'Drop to'} ${v} ${v === 1 ? 'case study' : 'case studies'}`,
  },
];

export const GROUPS: Group[] = ['Offer', 'Outreach', 'Time', 'Proof'];

export const DEFAULTS: Inputs = {
  P: 1500, n: 2, g: false, q: 3, f: 3, w: 5, dw: false,
  h: 5.5, s: 40, i: 8, d0: 3, c: 1,
};
