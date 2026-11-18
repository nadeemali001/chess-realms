import type { Square } from '@chess-realms/chess-core';
import { squareToWorld } from '@chess-realms/animation';

/** World x/z of a square's centre. */
export const toXZ = (s: Square): [number, number] => { const [x, , z] = squareToWorld(s); return [x, z]; };
