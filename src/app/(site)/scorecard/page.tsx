import type { Metadata } from "next";
import { FloralSpray } from "@/components/brand/Botanicals";
import { Heart, Mountains } from "@/components/brand/Ornaments";
import { Tile } from "@/components/brand/Tile";
import { PrintButton } from "@/components/ui/PrintButton";
import { brand } from "@/content/site";

export const metadata: Metadata = {
  title: "Printable Scorecard",
  description: "A printable Mahjletov scorecard for keeping track of your games.",
  alternates: { canonical: "/scorecard" },
};

export default function ScorecardPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-10 sm:px-8 print:max-w-none print:p-0">
      <div className="no-print mb-8 text-center">
        <p className="text-navy-soft">Print this card on letter paper. It fits on one page.</p>
        <div className="mt-4"><PrintButton label="Print scorecard" /></div>
      </div>
      <article className="frame-navy mx-auto max-w-[7.5in] px-8 pb-8 pt-8 text-center print:shadow-none">
        <Mountains variant="crest" priority className="mx-auto h-auto w-52" />
        <h1 className="mt-1 text-[3.2rem] font-bold tracking-[0.02em]">MAHJLETOV</h1>
        <p className="eyebrow text-[0.7rem]">{brand.fullName}</p>
        <div className="mt-4 flex items-center justify-center gap-4" aria-hidden="true">
          <span className="h-px w-16 bg-champagne" />
          <span className="eyebrow text-[0.95rem] tracking-[0.4em]">Scorecard</span>
          <span className="h-px w-16 bg-champagne" />
        </div>
        <div className="mt-5 flex justify-between gap-6 text-left text-sm text-navy">
          <span className="flex-1 border-b border-navy/40 pb-1">Date</span>
          <span className="flex-1 border-b border-navy/40 pb-1">Table</span>
        </div>
        <table className="mt-6 w-full border-collapse text-sm">
          <caption className="sr-only">Score table</caption>
          <thead>
            <tr>
              {["Player", "Game 1", "Game 2", "Game 3", "Total"].map((h, i) => (
                <th key={h} scope="col" className={`border border-navy/50 px-2 py-2 text-[0.66rem] font-semibold tracking-[0.16em] text-navy uppercase ${i === 0 ? "w-[34%] text-left" : ""}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: 8 }).map((_, r) => (
              <tr key={r}>
                {Array.from({ length: 5 }).map((__, c) => (
                  <td key={c} className="h-10 border border-navy/40"><span className="sr-only">{c === 0 ? `Player ${r + 1}` : ""}</span></td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <div className="relative mt-6 flex items-center justify-center">
          <FloralSpray className="h-16 w-auto" mirror />
          <Tile face="green-dragon" className="-mx-3 h-16 w-auto" />
          <FloralSpray className="h-16 w-auto" />
        </div>
        <p className="mt-3 font-[family-name:var(--font-display)] text-lg italic text-navy">{brand.tagline}</p>
        <div className="mt-2 flex items-center justify-center gap-3" aria-hidden="true">
          <span className="h-px w-14 bg-champagne" /><Heart className="h-2.5 w-2.5" /><span className="h-px w-14 bg-champagne" />
        </div>
      </article>
    </div>
  );
}
