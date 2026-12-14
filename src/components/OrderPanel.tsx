import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { DEFAULTS, GROUPS, INPUTS, formatUSD, type InputDef, type Inputs } from '../inputs';
import { shareUrl } from '../url';
import { IS_ARTIFACT } from '../env';
import { computeOdds, formatPct } from '../model';

type Props = {
  inputs: Inputs;
  prob: number;
  expectedMRR: number;
  onChange: <K extends keyof Inputs>(key: K, value: Inputs[K]) => void;
  onReset: () => void;
};

export function OrderPanel({ inputs, prob, expectedMRR, onChange, onReset }: Props) {
  return (
    <div className="panel">
      <div className="panel-head">
        <h2>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M3 7h4m5 0h9M3 17h9m5 0h4" />
            <circle cx="9.5" cy="7" r="2.5" /><circle cx="14.5" cy="17" r="2.5" />
          </svg>
          Your plan
        </h2>
        <span className="mobile-odds">
          <span>{formatPct(prob)} to reach goal</span>
          <span>{formatUSD(expectedMRR)} expected</span>
        </span>
        <button type="button" className="reset" aria-label="Reset to defaults" onClick={onReset}>
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M3 10a9 9 0 1 1 1.6 7M3 4v6h6" />
          </svg>
          Reset
        </button>
      </div>

      {GROUPS.map((g) => (
        <fieldset key={g} className="group">
          <legend>{g}</legend>
          {INPUTS.filter((d) => d.group === g).map((d) => (
            <Control key={d.key} def={d} inputs={inputs} onChange={onChange} />
          ))}
        </fieldset>
      ))}

      <a className="review" href="#targets">See results <span aria-hidden="true">↓</span></a>
    </div>
  );
}

function Control({ def, inputs, onChange }: { def: InputDef; inputs: Inputs; onChange: Props['onChange'] }) {
  const id = useId();
  const tipId = `${id}-why`;
  const [open, setOpen] = useState(false);
  const help = (
    <button
      type="button"
      className="why-btn"
      aria-label={`Why ${def.label.toLowerCase()} matters`}
      aria-expanded={open}
      aria-controls={tipId}
      onClick={() => setOpen(!open)}
      onKeyDown={(event) => { if (event.key === 'Escape') setOpen(false); }}
    >
      <svg viewBox="0 0 16 16" width="15" height="15" aria-hidden="true">
        <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.4" />
        <path d="M8 7.2 V11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
        <circle cx="8" cy="4.8" r="1" fill="currentColor" />
      </svg>
    </button>
  );
  const note = <p id={tipId} hidden={!open} className="why-tip">{def.why}</p>;

  if (def.kind === 'toggle') {
    const on = inputs[def.key];
    return (
      <div className="control control-toggle">
        <div className="control-row">
          <span className="control-label" id={`${id}-l`}>{def.label}</span>
          {help}
          <button
            type="button"
            role="switch"
            aria-checked={on}
            aria-labelledby={`${id}-l`}
            aria-describedby={tipId}
            className={`switch ${on ? 'is-on' : ''}`}
            onClick={() => onChange(def.key, !on)}
          >
            <span className="switch-text">{on ? 'On' : 'Off'}</span>
            <span className="switch-thumb" aria-hidden="true" />
          </button>
        </div>
        {note}
      </div>
    );
  }

  const v = inputs[def.key];
  const fill = (v - def.min) / (def.max - def.min);
  return (
    <div className="control">
      <div className="control-row">
        <label className="control-label" htmlFor={id}>{def.label}</label>
        {help}
        <span className="control-value">{def.format(v)}</span>
      </div>
      <input
        id={id}
        type="range"
        min={def.min}
        max={def.max}
        step={def.step}
        value={v}
        aria-valuetext={def.format(v)}
        aria-describedby={tipId}
        style={{ '--fill': `${fill * 100}%` } as CSSProperties}
        onChange={(e) => onChange(def.key, Number(e.target.value))}
      />
      {note}
    </div>
  );
}

type CopyState = 'idle' | 'copied' | 'failed';

export function CopyLink({ inputs }: { inputs: Inputs }) {
  const [state, setState] = useState<CopyState>('idle');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async () => {
    // Built from the current values, so it never lags behind the address bar.
    const url = IS_ARTIFACT ? summary(inputs) : shareUrl(inputs, DEFAULTS);
    let next: CopyState = 'copied';
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      next = 'failed';
    }
    setState(next);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState('idle'), 2000);
  };

  return (
    <button type="button" className={`copy-link ${state === 'copied' ? 'is-done' : ''}`} onClick={copy}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {state === 'copied' ? <path d="m4 12 5 5L20 6" /> : (
          <><rect x="8" y="8" width="12" height="13" rx="2.5" /><path d="M15 5V4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h.5" /></>
        )}
      </svg>
      <span aria-live="polite" aria-atomic="true">
        {state === 'copied' ? (IS_ARTIFACT ? 'Setup copied' : 'Link copied') : state === 'failed' ? 'Copy blocked' : IS_ARTIFACT ? 'Copy setup' : 'Copy link'}
      </span>
    </button>
  );
}

/** Plain-text summary of a setup, for pasting anywhere. */
export function summary(x: Inputs): string {
  const o = computeOdds(x);
  const lines = INPUTS.map((d) =>
    d.kind === 'toggle' ? `${d.label}: ${x[d.key] ? 'On' : 'Off'}` : `${d.label}: ${d.format(x[d.key])}`,
  );
  return [`Will Jaxon hit $10,000 MRR by Jan 11, 2027? ${formatPct(o.prob)} estimated chance (Goalshi)`, '', ...lines].join('\n');
}
