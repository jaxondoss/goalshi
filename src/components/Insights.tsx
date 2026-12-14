import { useMemo, useState } from 'react';
import { formatUSD, INPUTS, type Inputs } from '../inputs';
import { TARGET, topLevers, type Lever, type Odds, type Scope } from '../model';

const one = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

export function StatLine({ odds, price }: { odds: Odds; price: number }) {
  const short = odds.k - odds.capacity;
  return (
    <section className="stats" aria-label="Key numbers">
      <div className="stat">
        <span className="stat-label">Expected closes</span>
        <span className="stat-value">{one.format(odds.lambda)}</span>
        <span className="stat-sub">{`${one.format(odds.meetings)} meetings at ${Math.round(odds.closeRate * 100)}% before adjustments`}</span>
      </div>
      <div className="stat">
        <span className="stat-label">MRR at target</span>
        <span className="stat-value">{formatUSD(odds.k * price)}</span>
        <span className="stat-sub">{`${odds.k} clients at ${formatUSD(price)}`}</span>
      </div>
      <div className={`stat ${odds.capacityLimited ? 'is-warn' : ''}`}>
        <span className="stat-label">Delivery capacity</span>
        <span className="stat-value">{odds.capacity}</span>
        <span className="stat-sub">
          {odds.capacityLimited ? `Short by ${short}. Chance reduced by 70%.` : 'clients you can onboard'}
        </span>
      </div>
    </section>
  );
}

const decimal = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const chance = (p: number) => p < 0.0001 ? '<0.01%' : p > 0.9999 ? '>99.99%' : `${decimal.format(100 * p)}%`;

function effect(before: Odds, { key, result }: Lever) {
  switch (key) {
    case 'P': {
      const mrr = result.expectedMRR < before.expectedMRR ? 'falls' : 'rises';
      const from = formatUSD(before.expectedMRR);
      const to = formatUSD(result.expectedMRR);
      const clients = result.k === before.k ? `Still need ${result.k} clients.` : `Clients needed ${before.k} \u2192 ${result.k}.`;
      return from === to ? `${clients} Expected MRR stays near ${to}.` : `${clients} Expected MRR ${mrr} from ${from} to ${to}.`;
    }
    case 'c':
    case 'g':
      return `Assumed close rate rises from ${chance(before.closeRate)} to ${chance(result.closeRate)}.`;
    case 'w':
      return `Meetings from warm leads rise from ${decimal.format(before.warmMeetings)} to ${decimal.format(result.warmMeetings)}.`;
    case 'n':
    case 'q':
    case 'f':
    case 'dw':
      return `Meetings from cold outreach rise from ${decimal.format(before.coldMeetings)} to ${decimal.format(result.coldMeetings)}.`;
    default:
      return `Meetings ${decimal.format(before.meetings)} \u2192 ${decimal.format(result.meetings)}. Room for ${result.capacity} clients.`;
  }
}

type AuditProps = { inputs: Inputs; odds: Odds; onApply: (x: Inputs) => void };

export function AuditPanel({ inputs, odds, onApply }: AuditProps) {
  const [scope, setScope] = useState<Scope>('range');
  const [expanded, setExpanded] = useState(false);
  const [last, setLast] = useState<{ before: Inputs; move: Lever }>();
  const levers = useMemo(() => topLevers(inputs, INPUTS.length, TARGET, scope), [inputs, scope]);
  return (
    <section id="improve" className="card audit" aria-labelledby="audit-h" tabIndex={-1}>
      <div className="card-head">
        <h2 id="audit-h">Ways to improve</h2>
        <div className="tabs" role="group" aria-label="Changes to compare">
          {(['step', 'range'] as const).map((s) => (
            <button className={scope === s ? 'tab is-on' : 'tab'} key={s} type="button"
              aria-pressed={scope === s} onClick={() => { setScope(s); setExpanded(false); }}>
              {s === 'step' ? 'One step' : 'Full range'}
            </button>
          ))}
        </div>
      </div>
      <p className="card-sub">
        <strong>Chance of reaching $10k is {chance(odds.prob)}.</strong>{' '}
        {scope === 'step' ? 'Try one slider step or flip one switch.' : 'Compare the best setting for each input on its own.'}
      </p>
      {odds.capacityLimited && (
        <p className="audit-warning">You have time to onboard {odds.capacity} of {odds.k} clients. Check delivery time before adding more sales work.</p>
      )}
      <div role="status">
        {last?.move.next === inputs && (
          <div className="applied">
            <span>{INPUTS.find((d) => d.key === last.move.key)?.label} updated</span>
            <button className="text-btn" type="button" onClick={() => onApply(last.before)}>Undo</button>
          </div>
        )}
      </div>
      {levers.length === 0 ? (
        <p className="empty">
          {scope === 'step' ? 'No single step helps without adding a delivery gap. Try Full range.'
            : 'No single input raises this estimate without a bigger delivery gap.'}
        </p>
      ) : (
        <ul className="levers" id="moves">
          {levers.slice(0, expanded ? levers.length : 3).map((l) => (
            <li key={l.key} className="lever">
              <div className="lever-label">
                {l.label}
                <span>{effect(odds, l)}</span>
                {l.result.capacityLimited && (
                  <span className="gap-note">Still only enough time for {l.result.capacity} of {l.result.k} clients.</span>
                )}
              </div>
              <div className="lever-gain">
                <span className="sr-only">New chance </span>{chance(l.result.prob)}
                <span className="gain-detail">{l.gainCents < 0.01 ? 'Gain <0.01' : `+${decimal.format(l.gainCents)}`} pts</span>
              </div>
              <button type="button" className="btn-quiet" aria-label={`Apply ${l.label}`}
                onClick={() => { setLast({ before: inputs, move: l }); onApply(l.next); }}>
                Apply
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="audit-footer">
        <span>Estimated gains in percentage points</span>
        {levers.length > 3 && (
          <button className="text-btn" type="button" aria-expanded={expanded} aria-controls="moves"
            onClick={() => setExpanded(!expanded)}>
            {expanded ? 'Show top 3' : `Show all ${levers.length}`}
          </button>
        )}
      </div>
      <p className="card-sub">These are scenarios. Check pricing with buyers and count only leads and results you actually have.</p>
    </section>
  );
}

export function RulesAccordion() {
  return (
    <details className="card rules">
      <summary>
        <h2>How the estimate works</h2>
        <svg className="chev" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M4 6 L8 10 L12 6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className="rules-body">
        <p>
          Yes means Jaxon has at least $10,000 in monthly recurring revenue by 11:59 pm on Jan 11, 2027.
        </p>
        <p>
          MRR counts signed recurring monthly contracts only. Setup fees and one-off projects do not count.
        </p>
        <p>
          The plan covers Dec 11, 2026 to Jan 11, 2027. Changing the start day simulates the whole plan.
          The model discounts selling time by 25% for the holidays and reserves 30% of the rest for other sales work.
          It assumes a 0.6% cold booking rate before adjustments and a 40% booking rate for warm leads.
        </p>
        <p>
          The close rate starts at 20%. Each case study adds 5 percentage points and a guarantee adds 4.
          Higher prices reduce that rate. The model caps it at 60% and discounts expected sales by 35% for delays.
          Expected MRR uses those sales before any delivery penalty.
        </p>
        <p>
          A Poisson model estimates the chance of enough sales. If the plan leaves too little time
          to onboard those clients, the model reduces that chance by 70%. Suggested changes cannot
          create or increase a delivery shortfall. The model ranks changes by the chance of reaching
          $10,000, even if expected MRR falls. These assumptions have not been validated against actual sales.
        </p>
      </div>
    </details>
  );
}
