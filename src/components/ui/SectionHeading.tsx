import { GoldRule } from "@/components/brand/Ornaments";

export function SectionHeading({
  eyebrow, title, script, intro, align = "center", as: H = "h2", id,
}: {
  eyebrow?: string; title: React.ReactNode; script?: string; intro?: React.ReactNode; align?: "center" | "left"; as?: "h1" | "h2"; id?: string;
}) {
  const center = align === "center";
  return (
    <div data-reveal className={center ? "mx-auto max-w-2xl text-center" : "max-w-xl"}>
      {eyebrow && <p className="eyebrow text-antique">{eyebrow}</p>}
      {script && <p className="script mt-2 text-[2.6rem] leading-none text-mountain sm:text-[3rem]" aria-hidden="true">{script}</p>}
      <H id={id} className={`${script ? "mt-1" : "mt-3"} text-[2.5rem] sm:text-[3.2rem] lg:text-[3.6rem]`}>{title}</H>
      <GoldRule className={`mt-5 ${center ? "" : "!justify-start"}`} width="w-20" />
      {intro && <div className="lede mt-6">{intro}</div>}
    </div>
  );
}
