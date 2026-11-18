'use client';

import { Dialog } from './Dialog';
import { useUi } from './uiStore';

/** Credits. Generated from assets/LICENSES.md once third-party/AI assets exist (Phase 2+). */
export function Credits() {
  const close = useUi((s) => s.close);
  return (
    <Dialog title="Credits" onCancel={close} wide>
      <div className="lc-credits">
        <h3>Chess Realms</h3>
        <p>An original game. All names, factions and characters are original.</p>
        <h3>Placeholder art</h3>
        <p>
          The characters, stone textures and glyphs you see now are <b>temporary placeholders</b> built in code.
          They are not final art and will be replaced by finished models.
        </p>
        <h3>Built with</h3>
        <ul>
          <li>chess.js (BSD-2-Clause): rules and move validation</li>
          <li>three.js, React Three Fiber, drei (MIT): 3D rendering</li>
          <li>React, Next.js, zustand (MIT): interface and state</li>
        </ul>
      </div>
      <div className="lc-row">
        <button type="button" className="primary" onClick={close}>Back</button>
      </div>
    </Dialog>
  );
}
