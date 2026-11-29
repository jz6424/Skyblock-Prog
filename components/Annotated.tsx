import { annotate, npcMap, type Npc } from "@/lib/guide/npcs";

/** An NPC name that shows where they stand on hover, focus or tap. */
function NpcHover({ npc, label }: { npc: Npc; label: string }) {
  const map = npcMap(npc);
  return (
    <span className="npc" tabIndex={0}>
      {label}
      <span className="npc-tip" role="tooltip">
        <span className="npc-name">{npc.name}</span>
        <span className="npc-where">
          {npc.islandName}, at {npc.x}, {npc.y}, {npc.z}
        </span>
        <svg viewBox={`0 0 ${map.width} ${map.height}`} className="npc-map" role="img" aria-label={`Position of ${npc.name} among the other characters in ${npc.islandName}`}>
          <path d={map.others} className="npc-dots" />
          <circle cx={map.cx} cy={map.cy} r="5" className="npc-here" />
          <text x={map.width - 6} y="12" textAnchor="end" className="npc-north">
            N ↑
          </text>
        </svg>
        <span className="npc-note">
          Grey dots are the other characters there. Coordinates are x, y, z, as shown with F3.
        </span>
        {npc.wiki && (
          <a href={npc.wiki} target="_blank" rel="noreferrer">
            Wiki page
          </a>
        )}
      </span>
    </span>
  );
}

/** Text with any NPC names turned into location hovers. */
export function Annotated({ text }: { text: string }) {
  return (
    <>
      {annotate(text).map((part, index) =>
        typeof part === "string" ? part : <NpcHover key={index} npc={part.npc} label={part.label} />,
      )}
    </>
  );
}
