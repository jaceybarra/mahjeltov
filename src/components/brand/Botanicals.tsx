import type { SVGProps } from "react";

/* ---------------------------------------------------------------------------
   Blue five-petal flowers and sage leaves, drawn after the branding board.
   Pieces (<FlowerArt>, <LeafArt>) are <g> groups so larger compositions such
   as the emblem and the hero bouquet can arrange them in one SVG.
--------------------------------------------------------------------------- */

const PETAL = "M0 -2 C -12 -8 -21 -27 -11 -40 C -7 -45 -2 -43 0 -39 C 2 -43 7 -45 11 -40 C 21 -27 12 -8 0 -2 Z";

/** One flower centered on (0,0), ~92 units across at scale 1. */
export function FlowerArt({ x = 0, y = 0, scale = 1, rotate = 0, light = false }: { x?: number; y?: number; scale?: number; rotate?: number; light?: boolean }) {
  const fill = light ? "url(#mj-petal-light)" : "url(#mj-petal)";
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <g key={a} transform={`rotate(${a})`}>
          <path d={PETAL} fill={fill} stroke="#2F5F92" strokeOpacity="0.35" strokeWidth="0.8" />
          {/* petal veins, like watercolor lifting */}
          <path d="M0 -6 C -1 -18 -1 -26 -2 -34" stroke="#F8F7F1" strokeOpacity="0.45" strokeWidth="1" fill="none" strokeLinecap="round" />
          <path d="M0 -6 C 3 -15 5 -22 6 -30" stroke="#F8F7F1" strokeOpacity="0.3" strokeWidth="0.8" fill="none" strokeLinecap="round" />
        </g>
      ))}
      {/* White star eye between the petals */}
      {[36, 108, 180, 252, 324].map((a) => (
        <path key={a} transform={`rotate(${a})`} d="M0 0 L -2.2 -6 L 0 -13 L 2.2 -6 Z" fill="#FFFFFF" fillOpacity="0.95" />
      ))}
      {[0, 72, 144, 216, 288].map((a) => (
        <path key={`w${a}`} transform={`rotate(${a})`} d="M0 0 L -1.6 -5 L 0 -9 L 1.6 -5 Z" fill="#FFFFFF" fillOpacity="0.85" />
      ))}
      <circle r="4.6" fill="url(#mj-flower-heart)" />
      <circle r="1.6" cx="-0.6" cy="-0.6" fill="#7A5A2C" fillOpacity="0.55" />
    </g>
  );
}

/** A single sage leaf; base at (0,0), pointing up, ~60 units long at scale 1. */
export function LeafArt({ x = 0, y = 0, scale = 1, rotate = 0, tone = 1 }: { x?: number; y?: number; scale?: number; rotate?: number; tone?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`} opacity={tone}>
      <path d="M0 0 C -15 -14 -15 -42 0 -60 C 15 -42 15 -14 0 0 Z" fill="url(#mj-leaf)" stroke="#5C6E59" strokeOpacity="0.35" strokeWidth="0.8" />
      <path d="M0 -2 C 0.5 -20 0.5 -40 0 -56" stroke="#E7EDE3" strokeOpacity="0.6" strokeWidth="1" fill="none" />
      <path d="M0 -18 L -6 -26 M0 -30 L 6 -38 M0 -40 L -5 -47" stroke="#E7EDE3" strokeOpacity="0.35" strokeWidth="0.7" fill="none" />
    </g>
  );
}

/** A small bud. */
export function BudArt({ x = 0, y = 0, scale = 1, rotate = 0 }: { x?: number; y?: number; scale?: number; rotate?: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${rotate}) scale(${scale})`}>
      <path d="M0 0 C -7 -6 -7 -16 0 -22 C 7 -16 7 -6 0 0 Z" fill="url(#mj-petal)" />
      <path d="M0 0 C -5 -3 -6 -8 -4 -11 M0 0 C 5 -3 6 -8 4 -11" stroke="#849881" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </g>
  );
}

type SvgProps = Omit<SVGProps<SVGSVGElement>, "viewBox">;

/** Standalone flower. */
export function Flower({ light, ...props }: SvgProps & { light?: boolean }) {
  return (
    <svg viewBox="-50 -50 100 100" aria-hidden="true" focusable="false" {...props}>
      <FlowerArt light={light} />
    </svg>
  );
}

/**
 * The flowering sprig from the wordmark card: a curving stem with leaves,
 * two open flowers and a bud. Drawn upright; rotate/flip with CSS.
 */
export function Sprig(props: SvgProps) {
  return (
    <svg viewBox="0 0 160 300" aria-hidden="true" focusable="false" {...props}>
      <path d="M78 298 C 70 240 88 200 84 150 C 81 110 98 70 112 22" stroke="#7A8C6F" strokeWidth="2.2" fill="none" strokeLinecap="round" />
      <path d="M84 150 C 64 136 52 120 44 96" stroke="#7A8C6F" strokeWidth="1.8" fill="none" strokeLinecap="round" />
      <path d="M86 210 C 104 200 116 186 124 168" stroke="#7A8C6F" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <LeafArt x={84} y={262} rotate={-58} scale={0.95} />
      <LeafArt x={80} y={238} rotate={52} scale={0.9} />
      <LeafArt x={92} y={118} rotate={46} scale={0.82} />
      <LeafArt x={98} y={86} rotate={-40} scale={0.75} />
      <LeafArt x={106} y={52} rotate={30} scale={0.62} />
      <LeafArt x={60} y={128} rotate={-62} scale={0.7} />
      <BudArt x={112} y={24} rotate={14} scale={0.9} />
      <FlowerArt x={44} y={94} scale={0.62} rotate={-8} />
      <FlowerArt x={124} y={166} scale={0.5} rotate={20} light />
      <FlowerArt x={82} y={184} scale={0.42} rotate={8} />
    </svg>
  );
}

/**
 * Low horizontal spray of flowers and leaves: frames tile arrangements and
 * the bottom of invitations, as on the board's emblem and place card.
 */
export function FloralSpray({ mirror = false, ...props }: SvgProps & { mirror?: boolean }) {
  return (
    <svg viewBox="0 0 220 140" aria-hidden="true" focusable="false" {...props}>
      <g transform={mirror ? "translate(220 0) scale(-1 1)" : undefined}>
        <LeafArt x={150} y={120} rotate={-78} scale={1.05} />
        <LeafArt x={140} y={110} rotate={-38} scale={0.95} />
        <LeafArt x={120} y={118} rotate={-108} scale={0.8} tone={0.85} />
        <LeafArt x={168} y={96} rotate={-12} scale={0.8} />
        <LeafArt x={190} y={118} rotate={-150} scale={0.6} tone={0.8} />
        <FlowerArt x={188} y={70} scale={0.55} rotate={12} />
        <FlowerArt x={150} y={62} scale={0.72} rotate={-6} />
        <FlowerArt x={176} y={30} scale={0.42} rotate={30} light />
        <BudArt x={118} y={70} rotate={-48} scale={0.8} />
      </g>
    </svg>
  );
}

/** Corner flourish for invitation frames (top-left orientation). */
export function CornerFloral(props: SvgProps) {
  return (
    <svg viewBox="0 0 140 140" aria-hidden="true" focusable="false" {...props}>
      <path d="M6 128 C 20 90 46 60 92 38" stroke="#7A8C6F" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <LeafArt x={26} y={96} rotate={30} scale={0.6} />
      <LeafArt x={40} y={78} rotate={-40} scale={0.55} />
      <LeafArt x={62} y={60} rotate={40} scale={0.5} />
      <LeafArt x={80} y={46} rotate={-30} scale={0.45} />
      <FlowerArt x={30} y={36} scale={0.42} rotate={-10} />
      <FlowerArt x={96} y={36} scale={0.3} rotate={16} light />
      <BudArt x={16} y={70} rotate={-60} scale={0.7} />
    </svg>
  );
}
