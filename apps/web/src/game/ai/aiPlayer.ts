/**
 * Drives the vs-AI opponent: when it's the AI's turn, ask the engine, then play the move once the board is
 * idle (performances and battles finished, no menu open) and a minimum think time has passed. Stale answers
 * (undo, new game, restore) are dropped by checking the position is unchanged before playing.
 */
import { useGame } from '@/game/state/gameStore';
import { useUi } from '@/ui/uiStore';
import { engine } from './engine';
import { aiLevel, chooseMove, MIN_THINK_MS, positionCommand } from './levels';

const POLL_MS = 100;

/** Starts the AI player; returns a stop function. Runs while the play screen is open. */
export function startAiPlayer(): () => void {
  let stopped = false;
  let asked: string | null = null; // position key we already asked about
  if (useGame.getState().ai) engine().warmUp();

  const keyOf = () => { const g = useGame.getState().game; return `${g.startFen}|${g.history.join(' ')}`; };

  const check = () => {
    const s = useGame.getState();
    const myTurn = !!s.ai && !s.over && s.game.turn === s.ai.color;
    if (!myTurn) { asked = null; s.setThinking(false); return; }
    const key = keyOf();
    if (asked === key) return;
    asked = key;
    void play(key);
  };

  async function play(key: string) {
    const s = useGame.getState();
    const level = aiLevel(s.ai!.level);
    s.setThinking(true);
    const t0 = performance.now();
    const best = await engine().search(positionCommand(s.game.startFen, s.game.moves()), level);
    // Wait out the think time, then for the board to be free (performances, battles, menus, review).
    while (!stopped) {
      const g = useGame.getState();
      if (keyOf() !== key || g.over || !g.ai) return; // position changed underneath us
      const free = performance.now() - t0 >= MIN_THINK_MS && useUi.getState().overlay === null && g.viewPly === null;
      if (free) {
        const legal = g.game.legalMoves().map(({ from, to, promotion }) => ({ from, to, ...(promotion ? { promotion } : {}) }));
        const move = chooseMove(best, legal, level, Math.random);
        if (move && g.engineMove(move.from, move.to, move.promotion)) { g.setThinking(false); return; }
      }
      await new Promise((r) => setTimeout(r, POLL_MS));
    }
  }

  check();
  const unsub = useGame.subscribe(check);
  return () => { stopped = true; unsub(); engine().stop(); useGame.getState().setThinking(false); };
}
