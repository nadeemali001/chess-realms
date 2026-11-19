import { describe, expect, it } from 'vitest';
import { AI_LEVELS, aiLevel, chooseMove, goCommand, optionCommands, parseBestMove, positionCommand, type UciMove } from './levels';

describe('AI levels', () => {
  it('has 8 levels that only get stronger', () => {
    expect(AI_LEVELS).toHaveLength(8);
    for (let i = 1; i < AI_LEVELS.length; i++) {
      const [a, b] = [AI_LEVELS[i - 1]!, AI_LEVELS[i]!];
      expect(b.skill).toBeGreaterThan(a.skill);
      expect(b.movetime).toBeGreaterThanOrEqual(a.movetime);
      expect(b.mistake).toBeLessThanOrEqual(a.mistake);
    }
    expect(AI_LEVELS[7]!.skill).toBe(20);
  });

  it('clamps level numbers', () => {
    expect(aiLevel(0).level).toBe(1);
    expect(aiLevel(99).level).toBe(8);
  });

  it('builds UCI commands', () => {
    expect(positionCommand('8/8/8/8/8/8/8/K6k w - - 0 1', [])).toBe('position fen 8/8/8/8/8/8/8/K6k w - - 0 1');
    expect(positionCommand('startfen', [{ from: 'e2', to: 'e4' }, { from: 'a2', to: 'a1', promotion: 'q' }])).toBe('position fen startfen moves e2e4 a2a1q');
    expect(optionCommands(aiLevel(5))).toEqual(['setoption name Skill Level value 10']);
    expect(goCommand(aiLevel(1))).toBe('go depth 1 movetime 50');
  });
});

describe('parseBestMove', () => {
  it('reads moves, promotions and ponder suffixes', () => {
    expect(parseBestMove('bestmove e2e4 ponder e7e5')).toEqual({ from: 'e2', to: 'e4' });
    expect(parseBestMove('bestmove b7b8n')).toEqual({ from: 'b7', to: 'b8', promotion: 'n' });
  });
  it('rejects no-move and noise', () => {
    expect(parseBestMove('bestmove (none)')).toBeNull();
    expect(parseBestMove('info depth 3 score cp 20')).toBeNull();
  });
});

describe('chooseMove', () => {
  const legal: UciMove[] = [{ from: 'e2', to: 'e4' }, { from: 'd2', to: 'd4' }, { from: 'g1', to: 'f3' }];
  const best = { from: 'd2', to: 'd4' } as UciMove;

  it('plays the engine move when no mistake is rolled', () => {
    expect(chooseMove(best, legal, aiLevel(8), () => 0)).toEqual(best);
    expect(chooseMove(best, legal, aiLevel(1), () => 0.9)).toEqual(best);
  });
  it('injects a random legal move on a mistake roll', () => {
    expect(chooseMove(best, legal, aiLevel(1), () => 0)).toEqual(legal[0]);
  });
  it('falls back to a legal move when the engine answer is missing or illegal', () => {
    expect(chooseMove(null, legal, aiLevel(8), () => 0.5)).toEqual(legal[1]);
    expect(chooseMove({ from: 'a1', to: 'a8' } as UciMove, legal, aiLevel(8), () => 0.99)).toEqual(legal[2]);
  });
  it('returns null with no legal moves', () => {
    expect(chooseMove(best, [], aiLevel(8), () => 0)).toBeNull();
  });
});
