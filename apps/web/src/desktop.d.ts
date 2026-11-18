/** API exposed by the Electron preload script (apps/desktop). Absent in the browser. */
export interface DesktopBridge {
  platform: 'desktop';
  quit: () => void;
  save: {
    read: () => Promise<string | null>;
    write: (json: string) => Promise<void>;
    clear: () => Promise<void>;
  };
}

declare global {
  interface Window { chessRealms?: DesktopBridge }
}
