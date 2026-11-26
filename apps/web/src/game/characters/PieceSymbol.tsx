'use client';

/**
 * Piece symbol badge (owner request, ADR-028): a small round chess-symbol badge floating over each piece so
 * every piece type reads at a glance, even when two models look alike from the camera. Team-coloured
 * (Dominion crimson/gold, Covenant navy/silver). Settings → "Piece symbols" turns it off.
 * Never intercepts clicks; textures are shared (12 total) and drawn once on a canvas.
 */
import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import { CanvasTexture, SRGBColorSpace, type Sprite } from 'three';
import type { PieceType } from '@chess-realms/chess-core';

const GLYPH: Record<PieceType, string> = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
const STYLE = {
  sun: { fill: '#b3202f', ring: '#f4c95a', ink: '#ffe9a8' },
  crescent: { fill: '#1d3566', ring: '#c9d3e6', ink: '#eef3ff' },
} as const;
const SIZE = 0.22;

const cache = new Map<string, CanvasTexture>();
function badge(type: PieceType, emblem: 'sun' | 'crescent') {
  const key = `${emblem}-${type}`;
  let tex = cache.get(key);
  if (tex) return tex;
  const s = STYLE[emblem];
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2);
  g.fillStyle = s.fill; g.fill();
  g.lineWidth = 8; g.strokeStyle = s.ring; g.stroke();
  g.fillStyle = s.ink;
  g.font = '80px "Apple Symbols", "Segoe UI Symbol", "DejaVu Sans", "Noto Sans Symbols 2", serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(`${GLYPH[type]}︎`, 64, 70); // U+FE0E: text, not emoji, presentation
  tex = new CanvasTexture(c);
  tex.colorSpace = SRGBColorSpace;
  cache.set(key, tex);
  return tex;
}

const noRaycast = () => {};

/** `height`: the piece's model height (the badge floats just above its head, with a gentle bob). */
export function PieceSymbol({ type, emblem, height, hidden }: { type: PieceType; emblem: 'sun' | 'crescent'; height: number; hidden: boolean }) {
  const ref = useRef<Sprite>(null);
  const seed = useRef(Math.random() * 10);
  useFrame(({ clock }) => {
    if (ref.current) ref.current.position.y = height + 0.2 + Math.sin(clock.elapsedTime * 1.6 + seed.current) * 0.03;
  });
  return (
    <sprite ref={ref} scale={[SIZE, SIZE, 1]} raycast={noRaycast} visible={!hidden} renderOrder={10}>
      <spriteMaterial map={badge(type, emblem)} transparent depthWrite={false} toneMapped={false} />
    </sprite>
  );
}
