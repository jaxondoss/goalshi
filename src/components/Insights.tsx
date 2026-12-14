import { formatUSD, type Inputs } from '../inputs';
import type { Lever, Odds } from '../model';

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

const NOTES = [
  'At $1,500 per month you need 7 clients. At $2,500 you need 4, but the model assumes fewer prospects will sign.',
  'Start with warm leads and referrals while new email domains warm up.',
  'The model assumes fewer buyers are available during the holidays. Try booking calls before Dec 20.',
  'Setup work reduces the hours available for sales and client delivery.',
];

export function AuditPanel({ levers, onApply }: { levers: Lever[]; onApply: (x: Inputs) => void }) {
  return (
    <section className="card" aria-labelledby="audit-h">
      <div className="card-head">
        <h2 id="audit-h">Ways to improve</h2>
        <span className="card-sub">Change in percentage points</span>
      </div>
      {levers.length === 0 ? (
        <p className="empty">No single step raises this estimate.</p>
      ) : (
        <ul className="levers">
          {levers.map((l) => (
            <li key={l.key} className="lever">
              <span className="lever-label">{l.label}</span>
              <span className="lever-gain">{l.gainCents < 0.1 ? 'Under 0.1' : `+${l.gainCents.toFixed(1)}`}<span className="sr-only"> percentage points</span></span>
              <button type="button" className="btn-quiet" aria-label={`Apply ${l.label}`} onClick={() => onApply(l.next)}>
                Apply
              </button>
            </li>
          ))}
        </ul>
      )}
      <h3 className="notes-h">Planning notes</h3>
      <ul className="notes">
        {NOTES.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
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
          The plan covers Dec 11, 2026 to Jan 11, 2027. The model estimates meetings from outreach
          and referrals, then applies the close rate and a 35% reduction for deals that may take longer.
        </p>
        <p>
          A Poisson model estimates the chance of enough sales. If the plan leaves too little time
          to onboard those clients, the model reduces that chance by 70%. These assumptions have
          not been validated against actual sales. This is a practice estimate with no real money.
        </p>
      </div>
    </details>
  );
}
