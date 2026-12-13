import { Sprig } from "@/components/brand/Botanicals";
import { GoldRule, Mountains } from "@/components/brand/Ornaments";

/** The opening of every inner page: peaks, label, title, gold rule. */
export function PageHeader({ eyebrow, title, script, intro, sprig = true }: { eyebrow: string; title: React.ReactNode; script?: string; intro?: React.ReactNode; sprig?: boolean }) {
  return (
    <header className="relative overflow-hidden px-5 pb-12 pt-8 text-center sm:px-8 sm:pb-16 sm:pt-12">
      {sprig && <Sprig className="pointer-events-none absolute -right-8 top-10 hidden h-72 w-auto rotate-[10deg] md:block lg:right-[8%]" />}
      <Mountains variant="crest" priority className="anim-mountains mx-auto h-auto w-56 sm:w-72" />
      <p className="eyebrow anim-rise delay-1 mt-3 text-antique">{eyebrow}</p>
      {script && <p className="script anim-rise delay-1 mt-2 text-[2.6rem] leading-none text-mountain sm:text-[3.2rem]" aria-hidden="true">{script}</p>}
      <h1 className="anim-rise delay-2 mx-auto mt-2 max-w-3xl text-[2.8rem] sm:text-[3.8rem] lg:text-[4.4rem]">{title}</h1>
      <div data-reveal><GoldRule className="mt-5" width="w-24" /></div>
      {intro && <div className="lede anim-rise delay-3 mx-auto mt-6 max-w-2xl">{intro}</div>}
    </header>
  );
}
