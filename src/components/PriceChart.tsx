import { useEffect, useRef, useState } from 'react';
import { formatPct } from '../model';

export type Point = { t: number; prob: number };
type Range = 'LIVE' | '1H' | 'ALL';

const H = 166;
const PAD = { top: 12, right: 44, bottom: 24, left: 4 };

const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });

function pick(history: Point[], range: Range): Point[] {
  if (range === 'LIVE') return history.slice(-20);
  if (range === '1H') {
    const cutoff = Date.now() - 60 * 60 * 1000;
    const recent = history.filter((p) => p.t >= cutoff);
    return recent.length ? recent : history.slice(-1);
  }
  return history;
}

function niceMax(maxPct: number) {
  const steps = [5, 10, 20, 25, 50, 100];
  return steps.find((s) => s >= maxPct * 1.15) ?? 100;
}

export function PriceChart({ history }: { history: Point[] }) {
  const [range, setRange] = useState<Range>('ALL');
  const wrap = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(640);
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(160, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const pts = pick(history, range);
  const maxPct = niceMax(Math.max(...pts.map((p) => p.prob * 100)));
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;

  const x = (i: number) => PAD.left + (pts.length === 1 ? innerW : (i / (pts.length - 1)) * innerW);
  const y = (prob: number) => PAD.top + innerH - (Math.min(prob * 100, maxPct) / maxPct) * innerH;

  // Each estimate holds until the next change.
  let d = `M ${PAD.left} ${y(pts[0].prob)}`;
  pts.forEach((p, i) => {
    if (i > 0) d += ` H ${x(i)} V ${y(p.prob)}`;
  });
  d += ` H ${W - PAD.right}`;
  const lastY = y(pts[pts.length - 1].prob);
  const ticks = [0, maxPct / 2, maxPct];
  const now = pts[pts.length - 1];

  return (
    <section className="card chart-card" aria-labelledby="chart-h">
      <div className="card-head">
        <h2 id="chart-h">Estimate history</h2>
        <div className="tabs" role="group" aria-label="Chart range">
          {(['LIVE', '1H', 'ALL'] as Range[]).map((r) => (
            <button
              key={r}
              type="button"
              className={`tab ${range === r ? 'is-on' : ''}`}
              aria-label={r === 'LIVE' ? 'Live, last 20 estimates' : r === '1H' ? '1h, last hour' : 'All estimates this session'}
              aria-pressed={range === r}
              onClick={() => setRange(r)}
            >
              {r === 'LIVE' && <span className="live-dot" aria-hidden="true" />}
              {r}
            </button>
          ))}
        </div>
      </div>

      <div ref={wrap} className="chart-wrap">
        <svg
          className="chart"
          width={W}
          height={H}
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Chance of reaching the goal over ${pts.length} ${pts.length === 1 ? 'estimate' : 'estimates'}. Now ${formatPct(now.prob)}.`}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line className="grid" x1={PAD.left} x2={W - PAD.right} y1={y(t / 100)} y2={y(t / 100)} />
              <text className="axis" x={W - PAD.right + 8} y={y(t / 100) + 4}>{`${t}%`}</text>
            </g>
          ))}
          <path className="line" d={d} />
          <circle className="dot" cx={W - PAD.right} cy={lastY} r="4.5" />
          <text className="axis" x={PAD.left} y={H - 6}>{time.format(pts[0].t)}</text>
          <text className="axis" x={W - PAD.right} y={H - 6} textAnchor="end">Now</text>
        </svg>
      </div>
      <p className="chart-note">
        {pts.length === 1
          ? 'Adjust your plan to compare estimates in this session.'
          : `${pts.length} estimates of reaching the goal. Changes are saved for this session.`}
      </p>
    </section>
  );
}
