'use client';

/** DOM layer over the canvas during a battle: letterbox, banner, impact flash and skip. */
import { useEffect } from 'react';
import { useFinisher } from '@/game/combat/finisherStore';


export function FinisherOverlay() {
  const active = useFinisher((s) => s.active);
  const impactSeq = useFinisher((s) => s.impactSeq);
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
    </>
  );
}
