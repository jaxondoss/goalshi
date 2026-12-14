import { formatUSD } from '../inputs';
import { formatPct, TARGET, type StrikeRow } from '../model';

export function StrikeLadder({ rows }: { rows: StrikeRow[] }) {
  return (
    <section id="targets" className="card targets" aria-labelledby="ladder-h" tabIndex={-1}>
      <div className="card-head">
        <h2 id="ladder-h">Revenue targets</h2>
        <span className="card-sub">Chance of reaching each target</span>
      </div>
      <table className="ladder" aria-labelledby="ladder-h">
        <thead>
          <tr>
            <th scope="col">MRR</th>
            <th scope="col">Clients</th>
            <th scope="col" className="num">Chance</th>
          </tr>
        </thead>
        <tbody>
          {[...rows].reverse().map(({ strike, k, prob }) => (
            <tr key={strike} className={strike === TARGET ? 'is-main' : undefined}>
              <th scope="row">
                {formatUSD(strike)}
                {strike === TARGET && <span className="this-market">Goal</span>}
              </th>
              <td>{k}</td>
              <td className="num">
                <div className="chance">
                  <span className="track" aria-hidden="true">
                    <span style={{ width: `${prob * 100}%` }} />
                  </span>
                  <strong>{formatPct(prob)}</strong>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
