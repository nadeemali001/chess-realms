/** Faction crest: sun disc (Dominion) or crescent (Covenant), drawn as inline SVG. */
import type { FactionManifest } from '@chess-realms/factions';

export function Crest({ faction, size = 22 }: { faction: FactionManifest; size?: number }) {
  const c = faction.palette.ui;
  return (
    <svg className="lc-crest" width={size} height={size} viewBox="0 0 32 32" aria-hidden>
      <circle cx="16" cy="16" r="15" fill={faction.palette.stoneDeep} stroke={c} strokeWidth="1.2" />
      {faction.emblem === 'sun' ? (
        <g stroke={c} strokeWidth="1.6" fill="none">
          <circle cx="16" cy="16" r="5" />
          {Array.from({ length: 8 }, (_, i) => {
            const a = (i / 8) * Math.PI * 2;
            return <line key={i} x1={16 + Math.cos(a) * 8} y1={16 + Math.sin(a) * 8} x2={16 + Math.cos(a) * 11.5} y2={16 + Math.sin(a) * 11.5} />;
          })}
        </g>
      ) : (
        <path d="M20 7a10 10 0 1 0 0 18a8 8 0 1 1 0-18z" fill={c} />
      )}
    </svg>
  );
}
