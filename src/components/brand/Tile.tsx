import type { SVGProps } from "react";
import { GLYPHS } from "@/lib/glyphs";

/* ---------------------------------------------------------------------------
   Illustrated Mahjong tiles: ivory face, gold-foil rim and a navy back, as on
   the branding board. Faces follow real tile designs; the club draws them in
   its navy rather than the traditional red/green.
--------------------------------------------------------------------------- */

export type TileFace =
  | "green-dragon" // 發
  | "red-dragon" // 中
  | "white-dragon" // framed blank ("soap")
  | "east" | "south" | "west" | "north"
  | "flower"
  | "one-dot" | "five-dot"
  | "three-bam"
  | "three-crak";

export const TILE_LABELS: Record<TileFace, string> = {
  "green-dragon": "Green Dragon tile (發)",
  "red-dragon": "Red Dragon tile (中)",
  "white-dragon": "White Dragon tile",
  east: "East Wind tile (東)",
  south: "South Wind tile (南)",
  west: "West Wind tile (西)",
  north: "North Wind tile (北)",
  flower: "Flower tile",
  "one-dot": "One of Dots tile",
  "five-dot": "Five of Dots tile",
  "three-bam": "Three of Bams tile",
  "three-crak": "Three of Craks tile (三萬)",
};

const W = 100, H = 132; // tile body; the navy back adds depth below/right
const FACE = { x: 6, y: 6, w: 82, h: 112 };
const CX = FACE.x + FACE.w / 2, CY = FACE.y + FACE.h / 2;

/** Draw a glyph centered at (cx, cy), scaled to the given height. */
function GlyphAt({ ch, cx, cy, height, fill = "#214A73" }: { ch: string; cx: number; cy: number; height: number; fill?: string }) {
  const g = GLYPHS[ch];
  if (!g) return null;
  const [x0, y0, x1, y1] = g.b;
  const s = height / (y1 - y0);
  const tx = cx - ((x0 + x1) / 2) * s;
  const ty = cy - ((y0 + y1) / 2) * s;
  return <path d={g.d} fill={fill} transform={`translate(${tx} ${ty}) scale(${s})`} />;
}

function Dot({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={r} fill="#214A73" />
      <circle r={r * 0.72} fill="#FBF8EF" />
      <circle r={r * 0.56} fill="none" stroke="#214A73" strokeWidth={r * 0.1} />
      <circle r={r * 0.3} fill="#A67E43" />
      {[0, 60, 120, 180, 240, 300].map((a) => (
        <circle key={a} r={r * 0.07} cx={Math.cos((a * Math.PI) / 180) * r * 0.43} cy={Math.sin((a * Math.PI) / 180) * r * 0.43} fill="#214A73" />
      ))}
    </g>
  );
}

function Bamboo({ x, y, h, color }: { x: number; y: number; h: number; color: string }) {
  const w = h * 0.24;
  return (
    <g transform={`translate(${x - w / 2} ${y - h / 2})`}>
      <rect width={w} height={h} rx={w / 2} fill={color} />
      <rect x={w * 0.36} y={h * 0.08} width={w * 0.14} height={h * 0.84} rx={w * 0.07} fill="#FBF8EF" fillOpacity="0.55" />
      <rect x={-w * 0.12} y={h / 2 - h * 0.05} width={w * 1.24} height={h * 0.1} rx={h * 0.05} fill={color} />
      <rect x={-w * 0.12} y={-h * 0.01} width={w * 1.24} height={h * 0.08} rx={h * 0.04} fill={color} />
      <rect x={-w * 0.12} y={h * 0.93} width={w * 1.24} height={h * 0.08} rx={h * 0.04} fill={color} />
    </g>
  );
}

function FlowerFace() {
  // A single blue blossom on a stem, as on the board's flower tile.
  const P = "M0 -1 C -7 -5 -12 -16 -6 -23 C -4 -26 -1 -25 0 -22 C 1 -25 4 -26 6 -23 C 12 -16 7 -5 0 -1 Z";
  return (
    <g>
      <path d={`M${CX} ${CY + 2} C ${CX - 1} ${CY + 18} ${CX + 2} ${CY + 30} ${CX} ${CY + 44}`} stroke="#5C6E59" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d={`M${CX} ${CY + 30} C ${CX - 14} ${CY + 18} ${CX - 22} ${CY + 24} ${CX - 24} ${CY + 30} C ${CX - 16} ${CY + 34} ${CX - 8} ${CY + 34} ${CX} ${CY + 30} Z`} fill="url(#mj-leaf)" />
      <path d={`M${CX} ${CY + 26} C ${CX + 14} ${CY + 14} ${CX + 22} ${CY + 20} ${CX + 24} ${CY + 26} C ${CX + 16} ${CY + 30} ${CX + 8} ${CY + 30} ${CX} ${CY + 26} Z`} fill="url(#mj-leaf)" />
      <g transform={`translate(${CX} ${CY - 12})`}>
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} d={P} transform={`rotate(${a}) scale(1.05)`} fill="#2F5F92" />
        ))}
        {[36, 108, 180, 252, 324].map((a) => (
          <path key={a} transform={`rotate(${a})`} d="M0 0 L -1.4 -4 L 0 -8 L 1.4 -4 Z" fill="#FFFFFF" />
        ))}
        <circle r="2.6" fill="url(#mj-flower-heart)" />
      </g>
    </g>
  );
}

function Face({ face }: { face: TileFace }) {
  switch (face) {
    case "green-dragon": return <GlyphAt ch="發" cx={CX} cy={CY} height={64} />;
    case "red-dragon": return <GlyphAt ch="中" cx={CX} cy={CY} height={66} />;
    case "east": return <GlyphAt ch="東" cx={CX} cy={CY} height={64} />;
    case "south": return <GlyphAt ch="南" cx={CX} cy={CY} height={64} />;
    case "west": return <GlyphAt ch="西" cx={CX} cy={CY} height={60} />;
    case "north": return <GlyphAt ch="北" cx={CX} cy={CY} height={60} />;
    case "three-crak":
      return (
        <g>
          <GlyphAt ch="三" cx={CX} cy={CY - 26} height={30} />
          <GlyphAt ch="萬" cx={CX} cy={CY + 20} height={44} fill="#2F5F92" />
        </g>
      );
    case "white-dragon":
      return (
        <g fill="none" stroke="#628EB3">
          <rect x={FACE.x + 14} y={FACE.y + 16} width={FACE.w - 28} height={FACE.h - 32} rx="3" strokeWidth="3" />
          <rect x={FACE.x + 20} y={FACE.y + 22} width={FACE.w - 40} height={FACE.h - 44} rx="2" strokeWidth="1.2" />
        </g>
      );
    case "flower": return <FlowerFace />;
    case "one-dot":
      return (
        <g>
          <Dot x={CX} y={CY} r={30} />
          <circle cx={CX} cy={CY} r={34} fill="none" stroke="#5C6E59" strokeWidth="1.2" strokeDasharray="2 3" />
        </g>
      );
    case "five-dot": {
      const dx = 21, dy = 32, r = 14;
      return (
        <g>
          <Dot x={CX - dx} y={CY - dy} r={r} />
          <Dot x={CX + dx} y={CY - dy} r={r} />
          <Dot x={CX} y={CY} r={r} />
          <Dot x={CX - dx} y={CY + dy} r={r} />
          <Dot x={CX + dx} y={CY + dy} r={r} />
        </g>
      );
    }
    case "three-bam":
      return (
        <g>
          <Bamboo x={CX} y={CY - 24} h={40} color="#5C6E59" />
          <Bamboo x={CX - 17} y={CY + 24} h={40} color="#214A73" />
          <Bamboo x={CX + 17} y={CY + 24} h={40} color="#214A73" />
        </g>
      );
  }
}

/** The tile drawing as a <g>, 108 x 142 units, for use inside other SVGs. */
export function TileArt({ face, x = 0, y = 0, scale = 1, rotate = 0 }: { face: TileFace; x?: number; y?: number; scale?: number; rotate?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate} ${W / 2} ${H / 2}) scale(${scale})`}>
      {/* navy back peeking out below and to the right */}
      <rect x="5" y="8" width={W} height={H} rx="13" fill="url(#mj-tile-back)" />
      {/* gold-foil rim */}
      <rect x="0" y="0" width={W - 4} height={H - 4} rx="13" fill="url(#mj-gold)" />
      {/* ivory face */}
      <rect x={FACE.x - 2} y={FACE.y - 2} width={FACE.w + 4} height={FACE.h + 4} rx="10" fill="url(#mj-ivory)" />
      <rect x={FACE.x + 1} y={FACE.y + 1} width={FACE.w - 2} height={FACE.h - 2} rx="9" fill="none" stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="1.2" />
      <Face face={face} />
    </g>
  );
}

type TileProps = Omit<SVGProps<SVGSVGElement>, "viewBox"> & { face: TileFace; decorative?: boolean };

/** A standalone tile. Pass decorative when it is purely ornamental. */
export function Tile({ face, decorative = true, ...props }: TileProps) {
  return (
    <svg
      viewBox="-2 -2 112 146"
      role={decorative ? undefined : "img"}
      aria-hidden={decorative ? true : undefined}
      aria-label={decorative ? undefined : TILE_LABELS[face]}
      focusable="false"
      {...props}
    >
      <TileArt face={face} />
    </svg>
  );
}
