import { TileArt } from "./Tile";
import { FlowerArt, LeafArt } from "./Botanicals";
import { SketchHeart } from "./Ornaments";

/**
 * The horizontal script wordmark: "Mahjletov" in pen script with the small
 * powder-blue heart at the end of the stroke.
 * Recreated in Great Vibes; swap for the original vector file if one exists.
 */
export function Wordmark({ className = "", heart = true, as: Tag = "span" }: { className?: string; heart?: boolean; as?: "span" | "h1" | "p" }) {
  return (
    <Tag className={`script relative inline-block text-navy ${className}`}>
      <span className="relative">Mahjletov</span>
      {heart ? <SketchHeart className="absolute -right-[0.42em] top-[0.02em] h-[0.34em] w-[0.36em] rotate-12" /> : null}
    </Tag>
  );
}

/**
 * The circular club emblem: arched "Traverse Mountain", watercolor peaks,
 * MAHJLETOV in display capitals, three tiles framed by flowers, and the
 * tagline around the base. Fully vector, so it stays crisp at any size.
 */
export function Emblem({ className = "", title = "Mahjletov, Traverse Mountain Mahjong Club emblem", id = "emblem" }: { className?: string; title?: string; id?: string }) {
  return (
    <svg viewBox="0 0 400 400" className={className} role="img" aria-label={title}>
      <defs>
        <path id={`${id}-top`} d="M 62 200 A 138 138 0 0 1 338 200" />
        <path id={`${id}-bottom`} d="M 40 200 A 160 160 0 0 0 360 200" />
        <clipPath id={`${id}-clip`}><circle cx="200" cy="200" r="184" /></clipPath>
      </defs>
      <circle cx="200" cy="200" r="197" fill="#FFFFFF" />
      <circle cx="200" cy="200" r="196" fill="none" stroke="url(#mj-gold)" strokeWidth="3.5" />
      <circle cx="200" cy="200" r="189" fill="none" stroke="#214A73" strokeWidth="1.6" />
      <text fill="#214A73" style={{ fontFamily: "var(--font-sans)", fontWeight: 500, letterSpacing: "0.28em" }} fontSize="17">
        <textPath href={`#${id}-top`} startOffset="50%" textAnchor="middle">TRAVERSE MOUNTAIN</textPath>
      </text>
      <image href="/art/mountains-crest.webp" x="108" y="70" width="184" height="50" preserveAspectRatio="xMidYMid meet" />
      <text x="200" y="168" textAnchor="middle" fill="#214A73" stroke="#214A73" strokeWidth="0.9" strokeLinejoin="round" style={{ fontFamily: "var(--font-display)", fontWeight: 700, letterSpacing: "0.005em" }} fontSize="55">
        MAHJLETOV
      </text>
      {/* tapered swash beneath the name, curling at both ends as on the board */}
      <path d="M 92 186 C 155 172 248 168 312 172 C 250 173 156 180 96 191 Z" fill="#214A73" />
      <path d="M 94 189 C 80 192 72 183 78 176 C 83 171 91 174 90 180" fill="none" stroke="#214A73" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M 312 172 C 323 171 328 163 322 158 C 317 154 310 159 313 164" fill="none" stroke="#214A73" strokeWidth="1.5" strokeLinecap="round" />
      <text x="200" y="214" textAnchor="middle" fill="#214A73" style={{ fontFamily: "var(--font-sans)", fontWeight: 500, letterSpacing: "0.32em" }} fontSize="15.5">
        MAHJONG CLUB
      </text>
      <g clipPath={`url(#${id}-clip)`}>
        {/* leaves fanning out behind each bouquet */}
        <LeafArt x={82} y={262} rotate={-64} scale={0.68} />
        <LeafArt x={98} y={252} rotate={-30} scale={0.6} />
        <LeafArt x={318} y={262} rotate={64} scale={0.68} />
        <LeafArt x={302} y={252} rotate={30} scale={0.6} />
        <FlowerArt x={86} y={244} scale={0.3} light />
        <FlowerArt x={106} y={272} scale={0.42} />
        <FlowerArt x={120} y={250} scale={0.32} />
        <FlowerArt x={314} y={244} scale={0.3} light />
        <FlowerArt x={294} y={272} scale={0.42} />
        <FlowerArt x={280} y={250} scale={0.32} />
        <TileArt face="flower" x={119} y={232} scale={0.52} rotate={-7} />
        <TileArt face="five-dot" x={226} y={232} scale={0.52} rotate={7} />
        <TileArt face="green-dragon" x={168} y={224} scale={0.6} />
      </g>
      <path transform="translate(194 316) scale(0.5)" d="M12 21 C 11.4 20.4 2 13.6 2 7.4 C 2 4 4.6 1.6 7.4 1.6 C 9.4 1.6 11 2.8 12 4.6 C 13 2.8 14.6 1.6 16.6 1.6 C 19.4 1.6 22 4 22 7.4 C 22 13.6 12.6 20.4 12 21 Z" fill="#214A73" />
      <text fill="#214A73" style={{ fontFamily: "var(--font-display)", fontStyle: "italic", fontWeight: 600, letterSpacing: "0.01em" }} fontSize="20">
        <textPath href={`#${id}-bottom`} startOffset="50%" textAnchor="middle">Good Fortune. Great Friends. Beautiful Tiles.</textPath>
      </text>
    </svg>
  );
}
