/** Pure decisions behind the audio director (ADR-033), kept free of Web Audio so they can be unit-tested. */
import type { Color, GameOver, Square } from '@chess-realms/chess-core';
import { GAITS } from '@chess-realms/animation';
import type { PieceType } from '@chess-realms/chess-core';
import type { Stinger } from './synth';

/** Footfalls crossed between two walked distances (m), from the piece's gait stride. Knights leap instead. */
export function footstepsBetween(type: PieceType, prev: number, now: number): number {
  if (type === 'n' || now <= prev) return 0;
  const stride = GAITS[type].stride;
  return Math.floor(now / stride) - Math.floor(prev / stride);
}

/** Which stinger ends the game: vs AI it's the player's win or loss; in hot-seat any decisive result is a victory. */
export function stingerFor(over: Pick<GameOver, 'result'>, aiColor: Color | null): Stinger {
  if (over.result === '1/2-1/2') return 'draw';
  if (!aiColor) return 'victory';
  const winner: Color = over.result === '1-0' ? 'w' : 'b';
  return winner === aiColor ? 'defeat' : 'victory';
}

export interface TickCue { tock: boolean; urgent: boolean }

/** A tick when a running clock crosses a whole second (counting down); urgent in the last 10 s. */
export function tickCue(prevMs: number | undefined, ms: number): TickCue | null {
  if (prevMs === undefined || ms >= prevMs || ms <= 0) return null;
  const a = Math.ceil(prevMs / 1000), b = Math.ceil(ms / 1000);
  if (a === b) return null;
  return { tock: b % 2 === 1, urgent: b <= 10 };
}

/** Stereo position of a square as seen from the camera side (−0.6 left … 0.6 right). */
export function panForSquare(square: Square, fromBlack: boolean): number {
  const x = ('abcdefgh'.indexOf(square[0]!) - 3.5) / 3.5;
  return Math.round((fromBlack ? -x : x) * 0.6 * 100) / 100;
}
