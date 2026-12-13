import { FlowerArt, LeafArt, BudArt } from "./Botanicals";
import { TileArt, type TileFace } from "./Tile";

/**
 * Illustrated still-lifes of tiles and flowers. Used where a photograph
 * isn't available yet: clearly an illustration, never posing as a photo.
 */
export function Tableau({ variant = "trio", className = "", label }: { variant?: "trio" | "hand" | "wall" | "scatter"; className?: string; label?: string }) {
  const a11y = label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const };
  if (variant === "hand") {
    const faces: TileFace[] = ["one-dot", "three-bam", "green-dragon", "three-crak", "flower"];
    return (
      <svg viewBox="0 0 640 330" className={className} {...a11y}>
        <LeafArt x={52} y={300} rotate={-72} scale={1.2} />
        <LeafArt x={74} y={288} rotate={-28} scale={1.05} />
        <FlowerArt x={62} y={236} scale={0.72} />
        <BudArt x={30} y={270} rotate={-50} />
        <LeafArt x={588} y={300} rotate={72} scale={1.2} />
        <LeafArt x={566} y={288} rotate={28} scale={1.05} />
        <FlowerArt x={580} y={236} scale={0.66} light />
        {faces.map((f, i) => (
          <g key={f} className="tile-lift">
            <TileArt face={f} x={74 + i * 96} y={52 + (i - 2) * (i - 2) * 11} rotate={(i - 2) * 6} />
          </g>
        ))}
      </svg>
    );
  }
  if (variant === "wall") {
    const faces: TileFace[] = ["east", "south", "west", "north"];
    return (
      <svg viewBox="0 0 520 240" className={className} {...a11y}>
        {faces.map((f, i) => (
          <TileArt key={f} face={f} x={32 + i * 116} y={44} scale={0.98} />
        ))}
        <FlowerArt x={30} y={210} scale={0.5} />
        <LeafArt x={50} y={228} rotate={-60} scale={0.7} />
        <FlowerArt x={492} y={36} scale={0.45} light />
        <BudArt x={470} y={60} rotate={30} scale={0.8} />
      </svg>
    );
  }
  if (variant === "scatter") {
    return (
      <svg viewBox="0 0 500 400" className={className} {...a11y}>
        <TileArt face="red-dragon" x={70} y={70} rotate={-14} />
        <TileArt face="five-dot" x={200} y={40} rotate={6} />
        <TileArt face="white-dragon" x={316} y={96} rotate={16} />
        <TileArt face="three-bam" x={150} y={190} rotate={-4} />
        <TileArt face="flower" x={280} y={230} rotate={10} />
        <FlowerArt x={84} y={300} scale={0.8} />
        <LeafArt x={70} y={350} rotate={-60} scale={1.1} />
        <LeafArt x={110} y={350} rotate={-15} />
        <FlowerArt x={440} y={60} scale={0.6} light />
        <LeafArt x={444} y={110} rotate={160} scale={0.8} />
      </svg>
    );
  }
  // trio: the brand's three-tile arrangement framed by flowers
  return (
    <svg viewBox="0 0 520 300" className={className} {...a11y}>
      <LeafArt x={62} y={262} rotate={-82} scale={1.3} />
      <LeafArt x={78} y={246} rotate={-40} scale={1.2} />
      <LeafArt x={100} y={262} rotate={-112} scale={0.9} tone={0.85} />
      <FlowerArt x={86} y={190} scale={0.78} />
      <FlowerArt x={46} y={150} scale={0.52} light />
      <BudArt x={36} y={226} rotate={-60} scale={1.1} />
      <LeafArt x={458} y={262} rotate={82} scale={1.3} />
      <LeafArt x={442} y={246} rotate={40} scale={1.2} />
      <LeafArt x={420} y={262} rotate={112} scale={0.9} tone={0.85} />
      <FlowerArt x={434} y={190} scale={0.78} />
      <FlowerArt x={474} y={150} scale={0.52} light />
      <BudArt x={484} y={226} rotate={60} scale={1.1} />
      <g className="tile-lift">
        <TileArt face="flower" x={118} y={92} rotate={-8} scale={1.02} />
      </g>
      <g className="tile-lift">
        <TileArt face="five-dot" x={296} y={92} rotate={8} scale={1.02} />
      </g>
      <g className="tile-lift">
        <TileArt face="green-dragon" x={204} y={70} scale={1.1} />
      </g>
    </svg>
  );
}
