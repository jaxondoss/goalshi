import { useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import type { Side } from '../App';
import { DEFAULTS, GROUPS, INPUTS, type InputDef, type Inputs } from '../inputs';
import { shareUrl } from '../url';
import { IS_ARTIFACT } from '../env';
import { computeOdds, formatCents, formatPct } from '../model';

type Props = {
  inputs: Inputs;
  prob: number;
  side: Side;
  onSide: (s: Side) => void;
  onChange: <K extends keyof Inputs>(key: K, value: Inputs[K]) => void;
  onReset: () => void;
};

export function OrderPanel({ inputs, prob, side, onSide, onChange, onReset }: Props) {
  const price = side === 'yes' ? prob : 1 - prob;
  const cents = Math.max(1, Math.min(99, Math.round(price * 100)));
  const pays = 100 / cents;

  return (
    <div className="panel">
      <div className="panel-head">
        <div className="side-switch" role="group" aria-label="Side">
          <button type="button" className={`side yes ${side === 'yes' ? 'is-on' : ''}`} aria-pressed={side === 'yes'} onClick={() => onSide('yes')}>
            Yes {formatCents(prob)}
          </button>
          <button type="button" className={`side no ${side === 'no' ? 'is-on' : ''}`} aria-pressed={side === 'no'} onClick={() => onSide('no')}>
            No {formatCents(1 - prob)}
          </button>
        </div>
        <p className="payout">
          {`${side === 'yes' ? 'Yes' : 'No'} at ${formatCents(price)} pays `}
          <strong>{pays >= 10 ? `${Math.round(pays)}x` : `${pays.toFixed(1)}x`}</strong>
          {side === 'yes' ? ' if you hit it.' : ' if you miss.'}
        </p>
      </div>

      {GROUPS.map((g) => (
        <fieldset key={g} className="group">
          <legend>{g}</legend>
          {INPUTS.filter((d) => d.group === g).map((d) => (
            <Control key={d.key} def={d} inputs={inputs} onChange={onChange} />
          ))}
        </fieldset>
      ))}

      <div className="panel-actions">
        <CopyLink inputs={inputs} />
        <button type="button" className="btn-quiet" onClick={onReset}>
          Reset to defaults
        </button>
      </div>
    </div>
  );
}

function Control({ def, inputs, onChange }: { def: InputDef; inputs: Inputs; onChange: Props['onChange'] }) {
  const id = useId();
  const tipId = `${id}-why`;

  if (def.kind === 'toggle') {
    const on = inputs[def.key];
    return (
      <div className="control control-toggle">
        <div className="control-row">
          <span className="control-label" id={`${id}-l`}>{def.label}</span>
          <Why id={tipId} text={def.why} label={def.label} />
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
      </div>
    );
  }

  const v = inputs[def.key];
  const fill = (v - def.min) / (def.max - def.min);
  return (
    <div className="control">
      <div className="control-row">
        <label className="control-label" htmlFor={id}>{def.label}</label>
        <Why id={tipId} text={def.why} label={def.label} />
        <output className="control-value" htmlFor={id}>{def.format(v)}</output>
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
    </div>
  );
}

function Why({ id, text, label }: { id: string; text: string; label: string }) {
  const [open, setOpen] = useState(false);
  return (
    <span className={`why ${open ? 'is-open' : ''}`}>
      <button
        type="button"
        className="why-btn"
        aria-label={`Why ${label.toLowerCase()} matters`}
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
      >
        <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
          <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 7.2 V11.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="8" cy="4.8" r="1" fill="currentColor" />
        </svg>
      </button>
      <span role="tooltip" id={id} className="why-tip">{text}</span>
    </span>
  );
}

type CopyState = 'idle' | 'copied' | 'failed';

function CopyLink({ inputs }: { inputs: Inputs }) {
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
    <button type="button" className={`btn-quiet copy-link ${state === 'copied' ? 'is-done' : ''}`} onClick={copy}>
      <span aria-live="polite">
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
  return [`Will Jaxon hit $10,000 MRR by Jan 11, 2027? ${formatPct(o.prob)} chance (Break Odds)`, '', ...lines].join('\n');
}
