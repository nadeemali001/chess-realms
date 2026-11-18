'use client';

/** Modal card used by every menu and dialog: focuses its first control, Esc cancels, Tab stays inside. */
import { useEffect, useRef, type ReactNode } from 'react';

export function Dialog({ title, children, onCancel, wide, className }: {
  title: string; children: ReactNode; onCancel?: () => void; wide?: boolean; className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const card = ref.current;
    if (!card) return;
    const prev = document.activeElement as HTMLElement | null;
    const first = card.querySelector<HTMLElement>('[data-autofocus], button:not(:disabled), input, select');
    first?.focus();
    return () => prev?.focus?.();
  }, []);

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape' && onCancel) { e.stopPropagation(); e.preventDefault(); onCancel(); return; }
    if (e.key !== 'Tab' || !ref.current) return;
    const items = [...ref.current.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select, [tabindex="0"]')];
    if (!items.length) return;
    const first = items[0]!, last = items[items.length - 1]!;
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }

  return (
    <div className="lc-modal" role="dialog" aria-modal="true" aria-label={title} onKeyDown={onKeyDown}>
      <div ref={ref} className={`lc-modal-card stone-panel${wide ? ' wide' : ''}${className ? ` ${className}` : ''}`}>
        <h2>{title}</h2>
        {children}
      </div>
    </div>
  );
}
