import { useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULTS, type Inputs } from './inputs';
import { computeOdds, ladder, topLevers } from './model';
import { MarketTop } from './components/MarketTop';
import { PriceChart, type Point } from './components/PriceChart';
import { StrikeLadder } from './components/StrikeLadder';
import { AuditPanel, RulesAccordion, StatLine } from './components/Insights';
import { CopyLink, OrderPanel } from './components/OrderPanel';
import { readUrl, writeUrl } from './url';
import { IS_ARTIFACT } from './env';
import { loadSaved, save } from './storage';

export type Side = 'yes' | 'no';

const COMMIT_MS = 400;

export default function App() {
  const [inputs, setInputs] = useState<Inputs>(() => (IS_ARTIFACT ? loadSaved(DEFAULTS) : readUrl(DEFAULTS)));
  const [side, setSide] = useState<Side>('yes');
  const odds = useMemo(() => computeOdds(inputs), [inputs]);
  const rows = useMemo(() => ladder(inputs), [inputs]);
  const levers = useMemo(() => topLevers(inputs), [inputs]);

  // Estimate history: a point is recorded once the sliders settle, not on every drag pixel.
  const [history, setHistory] = useState<Point[]>(() => [{ t: Date.now(), prob: odds.prob }]);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = window.setTimeout(() => {
      if (IS_ARTIFACT) save(inputs, DEFAULTS);
      else writeUrl(inputs, DEFAULTS);
      setHistory((h) =>
        Math.abs(h[h.length - 1].prob - odds.prob) < 1e-9 ? h : [...h, { t: Date.now(), prob: odds.prob }],
      );
    }, COMMIT_MS);
    return () => window.clearTimeout(id);
  }, [inputs, odds.prob]);

  // Change arrow compares against the previous recorded estimate.
  const last = history[history.length - 1];
  const prev =
    Math.abs(last.prob - odds.prob) < 1e-9 ? history[history.length - 2]?.prob ?? last.prob : last.prob;

  const set = <K extends keyof Inputs>(key: K, value: Inputs[K]) =>
    setInputs((x) => ({ ...x, [key]: value }));

  return (
    <>
      <a className="skip" href="#market">Skip to goal</a>
      <header className="topbar">
        <div className="topbar-in">
          <span className="wordmark" translate="no">
            <img width="32" height="32" src={`${import.meta.env.BASE_URL}goalshi.svg`} alt="" />
            Goalshi
          </span>
          <span className="topbar-note">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M12 3 4 6v6q0 6 8 10 8-4 8-10V6Z" />
              <path d="m8.5 12 2.5 2.5 4.5-5" />
            </svg>
            Practice only. No real money.
          </span>
          <CopyLink inputs={inputs} />
        </div>
      </header>

      <main id="market" className="page" tabIndex={-1}>
        <section className="area-top" aria-label="Goal">
          <MarketTop odds={odds} prevProb={prev} side={side} onSide={setSide} />
        </section>

        <aside className="area-panel" aria-label="Inputs">
          <OrderPanel
            inputs={inputs}
            prob={odds.prob}
            expectedMRR={odds.expectedMRR}
            onChange={set}
            onReset={() => { setInputs(DEFAULTS); setSide('yes'); }}
          />
        </aside>

        <div className="area-rest">
          <StrikeLadder rows={rows} />
          <PriceChart history={history} />
          <StatLine odds={odds} price={inputs.P} />
          <AuditPanel levers={levers} onApply={setInputs} />
          <RulesAccordion />
        </div>
      </main>
    </>
  );
}
