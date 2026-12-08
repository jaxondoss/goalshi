import type { Side } from '../App';
import { formatCents, formatPct } from '../model';

type Props = {
  prob: number;
  prevProb: number;
  side: Side;
  onSide: (s: Side) => void;
};

export function MarketTop({ prob, prevProb, side, onSide }: Props) {
  const delta = (prob - prevProb) * 100;
  const moved = Math.abs(delta) >= 0.05;
  const up = delta > 0;
  // Keep a visible sliver at the extremes so both sides of the bar always show.
  const fill = Math.min(0.994, Math.max(0.006, prob));

  return (
    <div className="market-top">
      <div className="market-meta">
        <span className="chip">Business</span>
        <span className="meta-text">Closes Jan 11, 2027</span>
      </div>

      <div className="market-title">
        <div className="market-icon" aria-hidden="true">
          <svg viewBox="0 0 40 40" width="40" height="40">
            <rect width="40" height="40" rx="10" fill="var(--yes)" />
            <path d="M10 27 L17 20 L22 24 L30 13" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
        <h1>Will Jaxon hit $10,000 MRR by Jan 11, 2027?</h1>
      </div>

      <div className="headline-odds" aria-live="polite">
        <span className="big-pct">{formatPct(prob)}</span>
        <span className="big-label">chance</span>
        {moved && (
          <span className={`delta ${up ? 'is-up' : 'is-down'}`}>
            <span aria-hidden="true">{up ? '▲' : '▼'}</span>
            <span className="sr-only">{up ? 'up' : 'down'}</span> {Math.abs(delta).toFixed(1)}
          </span>
        )}
      </div>

      <div className="bar-labels">
        <span className="yes-text">Yes {formatPct(prob)}</span>
        <span className="no-text">No {formatPct(1 - prob)}</span>
      </div>
      <div
        className="odds-bar"
        role="meter"
        aria-label="Chance of Yes"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(prob * 1000) / 10}
        aria-valuetext={`${formatPct(prob)} Yes, ${formatPct(1 - prob)} No`}
      >
        <div className="odds-bar-yes" style={{ transform: `scaleX(${fill})` }} />
      </div>

      <div className="trade-buttons">
        <button
          type="button"
          className={`trade yes ${side === 'yes' ? 'is-picked' : ''}`}
          aria-pressed={side === 'yes'}
          onClick={() => onSide('yes')}
        >
          Yes <span className="trade-price">{formatCents(prob)}</span>
        </button>
        <button
          type="button"
          className={`trade no ${side === 'no' ? 'is-picked' : ''}`}
          aria-pressed={side === 'no'}
          onClick={() => onSide('no')}
        >
          No <span className="trade-price">{formatCents(1 - prob)}</span>
        </button>
      </div>
    </div>
  );
}
