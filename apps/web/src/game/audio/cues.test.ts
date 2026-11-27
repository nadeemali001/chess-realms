import { describe, expect, it } from 'vitest';
import { footstepsBetween, panForSquare, stingerFor, tickCue } from './cues';

describe('footstepsBetween', () => {
  it('counts stride boundaries crossed', () => {
    expect(footstepsBetween('p', 0, 0.29)).toBe(0);
    expect(footstepsBetween('p', 0.29, 0.31)).toBe(1);
    expect(footstepsBetween('p', 0, 0.95)).toBe(3);
  });
  it('is silent for knights (they leap) and when not advancing', () => {
    expect(footstepsBetween('n', 0, 3)).toBe(0);
    expect(footstepsBetween('r', 1, 1)).toBe(0);
  });
});

describe('stingerFor', () => {
  it('vs AI: the player wins or loses', () => {
    expect(stingerFor({ result: '1-0' }, 'b')).toBe('victory');
    expect(stingerFor({ result: '1-0' }, 'w')).toBe('defeat');
    expect(stingerFor({ result: '0-1' }, 'w')).toBe('victory');
  });
  it('hot-seat: any decisive result is a victory; draws are draws', () => {
    expect(stingerFor({ result: '0-1' }, null)).toBe('victory');
    expect(stingerFor({ result: '1/2-1/2' }, 'b')).toBe('draw');
  });
});

describe('tickCue', () => {
  it('ticks once per whole second crossed', () => {
    expect(tickCue(undefined, 59_000)).toBeNull();
    expect(tickCue(60_010, 59_990)).toEqual({ tock: false, urgent: false });
    expect(tickCue(59_010, 58_990)).toEqual({ tock: true, urgent: false });
    expect(tickCue(59_990, 59_500)).toBeNull();
  });
  it('is urgent in the last 10 seconds and silent when the clock is not running down', () => {
    expect(tickCue(10_020, 9_990)).toEqual({ tock: false, urgent: true });
    expect(tickCue(9_001, 8_999)).toEqual({ tock: true, urgent: true });
    expect(tickCue(5_000, 5_000)).toBeNull();
    expect(tickCue(5_000, 7_000)).toBeNull();
  });
});

describe('panForSquare', () => {
  it('pans by file and mirrors from Black\'s side', () => {
    expect(panForSquare('a1', false)).toBe(-0.6);
    expect(panForSquare('h8', false)).toBe(0.6);
    expect(panForSquare('a1', true)).toBe(0.6);
  });
});
