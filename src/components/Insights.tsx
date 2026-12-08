import { formatUSD, type Inputs } from '../inputs';
import { formatGain, type Lever, type Odds } from '../model';

const one = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 });

export function StatLine({ odds, price }: { odds: Odds; price: number }) {
  const short = odds.k - odds.capacity;
  return (
    <section className="stats" aria-label="Key numbers">
      <div className="stat">
        <span className="stat-label">Expected closes</span>
        <span className="stat-value">{one.format(odds.lambda)}</span>
        <span className="stat-sub">{`${one.format(odds.meetings)} meetings at ${Math.round(odds.closeRate * 100)}%`}</span>
      </div>
      <div className="stat">
        <span className="stat-label">Expected MRR</span>
        <span className="stat-value">{formatUSD(odds.expectedMRR)}</span>
        <span className="stat-sub">{`at ${formatUSD(price)} per client`}</span>
      </div>
      <div className="stat">
        <span className="stat-label">Clients needed</span>
        <span className="stat-value">{odds.k}</span>
        <span className="stat-sub">to reach $10,000</span>
      </div>
      <div className={`stat ${odds.capacityLimited ? 'is-warn' : ''}`}>
        <span className="stat-label">Delivery capacity</span>
        <span className="stat-value">{odds.capacity}</span>
        <span className="stat-sub">
          {odds.capacityLimited ? `Short by ${short}. Odds cut to 30%.` : 'clients you can onboard'}
        </span>
      </div>
    </section>
  );
}

const NOTES = [
  'Price is the biggest lever. At $1,500 you need 7 clients in a month; at $2,500 to $3,000 you need 4.',
  'Cold email from new domains needs about 2 weeks of warmup, so Day 3 sales means warm leads, Hoku referrals and direct DMs first, cold email second.',
  'Dec 20 to Jan 2 is a dead zone for buyers. Book calls before it.',
  'Clients buy outcomes, not a local GPU. Every hour on infra comes straight off selling time.',
];

export function AuditPanel({ levers, onApply }: { levers: Lever[]; onApply: (x: Inputs) => void }) {
  return (
    <section className="card" aria-labelledby="audit-h">
      <div className="card-head">
        <h2 id="audit-h">Audit</h2>
        <span className="card-sub">Best single moves right now</span>
      </div>
      {levers.length === 0 ? (
        <p className="empty">Every input is at its best setting. Go sell.</p>
      ) : (
        <ul className="levers">
          {levers.map((l) => (
            <li key={l.key} className="lever">
              <span className="lever-label">{l.label}</span>
              <span className="lever-gain">{formatGain(l.gainCents)}</span>
              <button type="button" className="btn-quiet" onClick={() => onApply(l.next)}>
                Apply
              </button>
            </li>
          ))}
        </ul>
      )}
      <h3 className="notes-h">From the plan audit</h3>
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
        <h2>Rules</h2>
        <svg className="chev" viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
          <path d="M4 6 L8 10 L12 6" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </summary>
      <div className="rules-body">
        <p>
          Resolves Yes if Jaxon has at least $10,000 in monthly recurring revenue by 11:59 pm on Jan 11, 2027.
        </p>
        <p>
          MRR counts signed recurring monthly contracts only. Setup fees and one-off projects do not count.
        </p>
        <p>
          The window is the home stretch from Dec 11, 2026 to Jan 11, 2027. Odds come from the model on this
          page, not from traders. This is a practice market with no real money.
        </p>
      </div>
    </details>
  );
}
