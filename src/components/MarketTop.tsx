import type { Side } from '../App';
import { formatUSD } from '../inputs';
import { formatPct, type Odds } from '../model';

type Props = {
  odds: Odds;
  prevProb: number;
  side: Side;
  onSide: (s: Side) => void;
};

// The model's price formatter caps the upper end. Show both tails as ranges here.
const chance = (p: number) => p > 0.99 ? '>99%' : formatPct(p);

export function MarketTop({ odds, prevProb, side, onSide }: Props) {
  const { prob, k, expectedMRR } = odds;
  const yes = side === 'yes';
  const delta = (prob - prevProb) * (yes ? 100 : -100);

  return (
    <div className="market-top">
      <div className="market-meta">
        <span className="chip">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="3" y="7" width="18" height="14" rx="3" />
            <path d="M8 7V5q0-2 2-2h4q2 0 2 2v2M3 12h18m-9-1v3" />
          </svg>
          Business
        </span>
        <span className="meta-text">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <rect x="3" y="5" width="18" height="16" rx="3" />
            <path d="M7 3v4m10-4v4M3 10h18" />
          </svg>
          By <time dateTime="2027-01-11">Jan 11, 2027</time>
        </span>
      </div>
      <h1>Will Jaxon hit $10,000 MRR?</h1>
      <p className="goal-detail">Monthly recurring revenue from signed contracts</p>

      <div className="forecast">
        <div className={`headline-odds ${side}-text`} aria-live="polite" aria-atomic="true">
          <span className="big-pct">{chance(yes ? prob : 1 - prob)}</span>
          <span className="big-label">Estimated chance of {yes ? 'hitting' : 'missing'} the goal</span>
          {Math.abs(delta) >= 0.05 && (
            <span className={`delta ${delta > 0 ? 'yes-text' : 'no-text'}`}>
              <span aria-hidden="true">{delta > 0 ? '↑' : '↓'}</span>
              <span className="sr-only">{delta > 0 ? 'Up' : 'Down'}</span> {Math.abs(delta).toFixed(1)} points
            </span>
          )}
        </div>
        <dl className="forecast-detail">
          <div><dt>Clients needed</dt><dd>{k}</dd></div>
          <div><dt>Expected MRR</dt><dd>{formatUSD(expectedMRR)}</dd></div>
        </dl>
      </div>

      <div className="outcomes" role="group" aria-label="Which chance to show">
        {(['yes', 'no'] as const).map((s) => (
          <button key={s} type="button" className={`outcome ${s}-text`} aria-pressed={side === s} onClick={() => onSide(s)}>
            <span className="outcome-dot" aria-hidden="true" />
            {s === 'yes' ? 'Yes' : 'No'}
            <span className="outcome-value">{chance(s === 'yes' ? prob : 1 - prob)}</span>
          </button>
        ))}
      </div>
      <div
        className="odds-bar"
        role="meter"
        aria-label="Chance of reaching the goal"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={prob * 100}
        aria-valuetext={`${chance(prob)} Yes, ${chance(1 - prob)} No`}
      >
        <div className="odds-bar-yes" style={{ transform: `scaleX(${prob})` }} />
      </div>
      <nav className="jump-links" aria-label="Plan results">
        <a className="jump" href="#targets">Revenue targets</a>
        <a className="jump" href="#improve">Ways to improve</a>
      </nav>
    </div>
  );
}
