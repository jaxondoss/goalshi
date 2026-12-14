// Slider and toggle definitions. Values are stored in "display units"
// (selling share is 40 for 40%), and the model converts.

export type Inputs = {
  P: number; // price per client, $/mo
  n: number; // niche focus 1..4
  g: boolean; // risk-reversal guarantee
  q: number; // personalization 1..5
  f: number; // total touches per lead, including the first message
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
    why: 'A higher price lowers the assumed close rate. It helps most when it cuts the number of clients needed for $10k. Expected revenue can still fall.',
    min: 500, max: 5000, step: 250,
    format: (v) => `${formatUSD(v)}/mo`,
    move: (v) => `Try ${formatUSD(v)} per client`,
  },
  {
    kind: 'slider', key: 'n', group: 'Offer', label: 'Niche focus',
    why: 'The model gives a narrow niche 60% more cold meetings than two niches. It leaves referrals unchanged.',
    min: 1, max: 4, step: 1,
    format: (v) => NICHE_LABELS[v],
    move: (v) => `Focus on ${NICHE_LABELS[v].toLowerCase()}`,
  },
  {
    kind: 'toggle', key: 'g', group: 'Offer', label: 'Risk-reversal guarantee',
    why: 'A guarantee adds 4 percentage points to the assumed close rate before pricing adjustments. Only count one you can honor.',
    move: (on) => (on ? 'Add a guarantee' : 'Drop the guarantee'),
  },
  {
    kind: 'slider', key: 'q', group: 'Outreach', label: 'Personalization level',
    why: 'Each level adds a minute per first message. The model assumes the extra replies are worth the time up to level 3.',
    min: 1, max: 5, step: 1,
    format: (v) => `${v} of 5`,
    move: (v, up) => `${up ? 'Raise' : 'Lower'} personalization to ${v}`,
  },
  {
    kind: 'slider', key: 'f', group: 'Outreach', label: 'Touches per lead',
    why: 'Count the first message. Each follow-up costs 30% of the first message’s time. The model assumes three touches produce the most meetings per hour.',
    min: 1, max: 6, step: 1,
    format: (v) => `${v} ${v === 1 ? 'touch' : 'touches'}`,
    move: (v) => `Try ${v} ${v === 1 ? 'touch' : 'touches'} per lead`,
  },
  {
    kind: 'slider', key: 'w', group: 'Outreach', label: 'Warm leads and referrals',
    why: 'Each warm lead has an assumed 40% chance of a meeting. Count each person once and only include real contacts.',
    min: 0, max: 20, step: 1,
    format: (v) => `${v} ${v === 1 ? 'lead' : 'leads'}`,
    move: (v) => `Try ${v} warm ${v === 1 ? 'lead' : 'leads'}`,
  },
  {
    kind: 'toggle', key: 'dw', group: 'Outreach', label: 'Sending domains already warmed',
    why: 'The model assumes 40% fewer cold meetings if your domains are new. Switch this on only if they are already warmed.',
    move: (on) => (on ? 'Use warmed domains' : 'Switch to cold domains'),
  },
  {
    kind: 'slider', key: 'h', group: 'Time', label: 'Hours per day',
    why: 'Average working hours per calendar day, including days off. Setup, selling and delivery all use this time.',
    min: 4, max: 9, step: 0.5,
    format: (v) => `${hrs(v)}/day`,
    move: (v, up) => `${up ? 'Work' : 'Drop to'} ${hrs(v)} a day`,
  },
  {
    kind: 'slider', key: 's', group: 'Time', label: 'Share of hours on selling',
    why: 'More selling time can mean more meetings. If you run out of time to onboard enough clients, the estimate drops by 70%.',
    min: 10, max: 90, step: 5,
    format: (v) => `${v}%`,
    move: (v, up) => `${up ? 'Sell' : 'Sell only'} ${v}% of the time`,
  },
  {
    kind: 'slider', key: 'i', group: 'Time', label: 'Infra and tinkering hours per week',
    why: 'Weekly setup hours come out of your working time before it is split between sales and delivery.',
    min: 0, max: 20, step: 1,
    format: (v) => `${hrs(v)}/wk`,
    move: (v, up) => `${up ? 'Raise' : 'Cut'} tinkering to ${hrs(v)}/wk`,
  },
  {
    kind: 'slider', key: 'd0', group: 'Time', label: 'Day outreach starts',
    why: 'Day 1 is Dec 11. Starting later leaves fewer days for cold outreach and delivery. This is a scenario for the full plan.',
    min: 1, max: 10, step: 1,
    format: (v) => `Day ${v}`,
    move: (v) => `Test a Day ${v} start`,
  },
  {
    kind: 'slider', key: 'c', group: 'Proof', label: 'Case studies with results',
    why: 'Each documented result adds 5 percentage points to the assumed close rate before pricing adjustments. Count only results you can show.',
    min: 0, max: 3, step: 1,
    format: (v) => `${v} ${v === 1 ? 'case study' : 'case studies'}`,
    move: (v) => `Use ${v} verified ${v === 1 ? 'case study' : 'case studies'}`,
  },
];

export const GROUPS: Group[] = ['Offer', 'Outreach', 'Time', 'Proof'];

export const DEFAULTS: Inputs = {
  P: 1500, n: 2, g: false, q: 3, f: 3, w: 5, dw: false,
  h: 5.5, s: 40, i: 8, d0: 3, c: 1,
};
