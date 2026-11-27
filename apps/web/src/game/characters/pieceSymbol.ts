/**
 * Piece symbol badge texture (owner request, ADR-028 amended): a round team-coloured chess-symbol badge
 * (Dominion crimson/gold, Covenant navy/silver). The selected piece stands on it in place of the plain
 * selection ring, so clicking a piece shows what it is. Textures are cached (12 total), drawn once.
 */
import { CanvasTexture, SRGBColorSpace } from 'three';
import type { PieceType } from '@chess-realms/chess-core';

const GLYPH: Record<PieceType, string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const STYLE = {
  sun: { fill: '#b3202f', ring: '#f4c95a', ink: '#ffe9a8' },
  crescent: { fill: '#1d3566', ring: '#c9d3e6', ink: '#eef3ff' },
} as const;

const cache = new Map<string, CanvasTexture>();

export function badgeTexture(type: PieceType, emblem: 'sun' | 'crescent') {
  const key = `${emblem}-${type}`;
  let tex = cache.get(key);
  if (tex) return tex;
  const s = STYLE[emblem];
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  g.beginPath(); g.arc(128, 128, 118, 0, Math.PI * 2);
  g.fillStyle = s.fill; g.fill();
  g.lineWidth = 14; g.strokeStyle = s.ring; g.stroke();
  g.fillStyle = s.ink;
  g.font = '150px "Apple Symbols", "Segoe UI Symbol", "DejaVu Sans", "Noto Sans Symbols 2", serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(`${GLYPH[type]}︎`, 128, 168); // U+FE0E: text, not emoji, presentation. Near the front edge so it shows in front of the piece.
  tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  tex.anisotropy = 8;
  cache.set(key, tex);
  return tex;
}
