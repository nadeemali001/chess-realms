/**
 * Save / Continue (03-GAME-DESIGN §6): autosave after every move (and once a second while a clock runs).
 * Desktop: JSON file in the app-data folder via the preload bridge. Browser: localStorage.
 * Only unfinished games are kept; a finished game clears the save.
 */
import type { Color } from '@chess-realms/chess-core';
import type { FactionMapping } from '@chess-realms/factions';

export interface SaveData {
  version: 1;
  pgn: string;
  timeControl: string;
  clocks: Record<Color, number> | null;
  factionMapping: FactionMapping;
  flipped: boolean;
  savedAt: string;
  /** Vs AI opponent (absent for hot-seat). */
  ai?: { level: number; color: Color };
}

const KEY = 'chess-realms:save';

function local(): Storage | null {
  try { return window.localStorage; } catch { return null; }
}

export async function readSave(): Promise<SaveData | null> {
  try {
    const raw = window.chessRealms ? await window.chessRealms.save.read() : local()?.getItem(KEY) ?? null;
    if (!raw) return null;
    const data = JSON.parse(raw) as SaveData;
    return data?.version === 1 && typeof data.pgn === 'string' ? data : null;
  } catch {
    return null;
  }
}

export async function writeSave(data: SaveData): Promise<void> {
  const json = JSON.stringify(data);
  try {
    if (window.chessRealms) await window.chessRealms.save.write(json);
    else local()?.setItem(KEY, json);
  } catch { /* storage full or blocked: Continue just won't be offered */ }
}

export async function clearSave(): Promise<void> {
  try {
    if (window.chessRealms) await window.chessRealms.save.clear();
    else local()?.removeItem(KEY);
  } catch { /* ignore */ }
}
