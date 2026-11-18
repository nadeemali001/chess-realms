'use client';

/** DOM layer over the canvas: letterbox, banner, impact flash, skip and finisher-mode control. */
import { useEffect } from 'react';
import type { FinisherMode } from '@living-chess/animation';
import { useFinisher } from '@/lib/finisherStore';

const MODES: { id: FinisherMode; label: string }[] = [
  { id: 'full', label: 'Full' },
  { id: 'short', label: 'Short' },
  { id: 'off', label: 'Off' },
];

export function FinisherOverlay() {
  const active = useFinisher((s) => s.active);
  const impactSeq = useFinisher((s) => s.impactSeq);
  const mode = useFinisher((s) => s.mode);
  const setMode = useFinisher((s) => s.setMode);
  const finish = useFinisher((s) => s.finish);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!useFinisher.getState().active) return;
      if (e.key === ' ' || e.key === 'Escape') { e.preventDefault(); useFinisher.getState().finish(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <div className={`lc-letterbox${active ? ' on' : ''}`} aria-hidden />
      {active && (
        <div className="lc-banner" key={active.startedAt} role="status">
          <span className="who">{active.plan.spec.attackerLabel}</span>
          <span className="what">{active.plan.spec.title}</span>
        </div>
      )}
      {impactSeq > 0 && <div className="lc-flash" key={impactSeq} aria-hidden />}
      {impactSeq > 0 && active?.plan.slowmo && <div className="lc-slowmo" key={`s${impactSeq}`} aria-hidden>◷ slow-mo</div>}
      {active && (
        <button type="button" className="lc-skip" onClick={finish}>
          Skip <kbd>Space</kbd>
        </button>
      )}
      <div className="lc-modes" role="group" aria-label="Capture finishers">
        <span>Finishers</span>
        {MODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>
            {m.label}
          </button>
        ))}
      </div>
    </>
  );
}
