import { formatUSD } from '../inputs';
import { formatCents, formatPct, TARGET, type StrikeRow } from '../model';

export function StrikeLadder({ rows }: { rows: StrikeRow[] }) {
  return (
    <section className="card" aria-labelledby="ladder-h">
      <div className="card-head">
        <h2 id="ladder-h">MRR by Jan 11, 2027</h2>
        <span className="card-sub">Same model, different finish lines</span>
      </div>
      <table className="ladder">
        <thead>
          <tr>
            <th scope="col">Strike</th>
            <th scope="col" className="num">Chance</th>
            <th scope="col" className="hide-sm">Clients needed</th>
            <th scope="col" className="num">
              <span className="sr-only">Prices</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {[...rows].reverse().map((r) => (
            <tr key={r.strike} className={r.strike === TARGET ? 'is-main' : undefined}>
              <th scope="row">
                <span className="strike">{`≥ ${formatUSD(r.strike)}`}</span>
                {r.strike === TARGET && <span className="this-market">This market</span>}
              </th>
              <td className="num chance">{formatPct(r.prob)}</td>
              <td className="hide-sm">{`${r.k} ${r.k === 1 ? 'client' : 'clients'}`}</td>
              <td className="num">
                <span className="pill yes">Yes {formatCents(r.prob)}</span>
                <span className="pill no">No {formatCents(1 - r.prob)}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
