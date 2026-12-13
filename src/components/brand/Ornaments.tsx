import Image from "next/image";
import type { SVGProps } from "react";
import panorama from "../../../public/art/mountains-panorama.webp";
import crest from "../../../public/art/mountains-crest.webp";
import brush from "../../../public/art/brush-swash.webp";

/** The small navy heart that punctuates the brand. */
export function Heart({ className = "h-3 w-3", color = "#214A73", ...props }: SVGProps<SVGSVGElement> & { color?: string }) {
  return (
    <svg viewBox="0 0 24 22" className={className} aria-hidden="true" focusable="false" {...props}>
      <path
        d="M12 21 C 11.4 20.4 2 13.6 2 7.4 C 2 4 4.6 1.6 7.4 1.6 C 9.4 1.6 11 2.8 12 4.6 C 13 2.8 14.6 1.6 16.6 1.6 C 19.4 1.6 22 4 22 7.4 C 22 13.6 12.6 20.4 12 21 Z"
        fill={color}
      />
    </svg>
  );
}

/** Hand-drawn outline heart, as beside the board's script wordmark. */
export function SketchHeart({ className = "h-8 w-8", ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 40 38" className={className} aria-hidden="true" focusable="false" {...props}>
      <path
        d="M20 34 C 14 28 4 21 4 12 C 4 6.5 8 3.5 12 3.5 C 15.5 3.5 18.5 6 20 9.5 C 21.5 6 24.5 3.5 28 3.5 C 32 3.5 36 6.5 36 12 C 36 21 26 28 20 34 Z"
        fill="#A6BCD2"
        fillOpacity="0.55"
        stroke="#628EB3"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M11 9 C 9 11 9 14 10 16" stroke="#FAF9F5" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Gold rule with a navy heart in the middle: the board's divider.
 * Lines draw into place when the parent <Reveal> becomes visible.
 */
export function GoldRule({ className = "", width = "w-56", heart = true, align = "center" }: { className?: string; width?: string; heart?: boolean; align?: "center" | "start" }) {
  if (align === "start") {
    return (
      <div className={`flex items-center gap-2 ${className}`} aria-hidden="true">
        <span className="draw-line block h-px w-10 bg-champagne" style={{ transformOrigin: "left" }} />
        <span className="h-1.5 w-1.5 shrink-0 rotate-45 border border-antique" />
        <span className="draw-line block h-px w-16 bg-linear-to-r from-champagne to-champagne/0" style={{ transformOrigin: "left" }} />
      </div>
    );
  }
  return (
    <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
      <span className={`draw-line block h-px ${width} max-w-[38%] bg-linear-to-l from-champagne to-champagne/0`} style={{ transformOrigin: "right" }} />
      {heart ? <Heart className="h-3 w-3 shrink-0" /> : <span className="h-1.5 w-1.5 rotate-45 border border-antique" />}
      <span className={`draw-line block h-px ${width} max-w-[38%] bg-linear-to-r from-champagne to-champagne/0`} style={{ transformOrigin: "left" }} />
    </div>
  );
}

/** Short gold dashes either side of an eyebrow label, as on the wordmark card. */
export function Flanked({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex items-center justify-center gap-4 ${className}`}>
      <span aria-hidden="true" className="draw-line hidden h-px w-10 bg-champagne sm:block" style={{ transformOrigin: "right" }} />
      {children}
      <span aria-hidden="true" className="draw-line hidden h-px w-10 bg-champagne sm:block" style={{ transformOrigin: "left" }} />
    </div>
  );
}

/** Watercolor mountain art. Decorative, so alt is empty. */
export function Mountains({
  variant = "crest",
  className = "",
  priority = false,
  sizes,
}: {
  variant?: "crest" | "panorama";
  className?: string;
  priority?: boolean;
  sizes?: string;
}) {
  const src = variant === "crest" ? crest : panorama;
  return (
    <Image
      src={src}
      alt=""
      aria-hidden="true"
      priority={priority}
      sizes={sizes ?? (variant === "crest" ? "(max-width: 640px) 70vw, 420px" : "100vw")}
      className={`pointer-events-none select-none ${className}`}
      draggable={false}
    />
  );
}

/**
 * A line of text laid over a single powder-blue watercolor brush stroke,
 * like the tagline and motto swatches on the branding board.
 */
export function Swash({ children, className = "", as: Tag = "span" }: { children: React.ReactNode; className?: string; as?: "span" | "p" | "div" }) {
  return (
    <Tag className={`relative isolate inline-block px-[0.9em] py-[0.35em] ${className}`}>
      <Image
        src={brush}
        alt=""
        aria-hidden="true"
        sizes="(max-width: 640px) 90vw, 560px"
        className="swash-paint pointer-events-none absolute inset-x-[-4%] top-1/2 -z-10 h-[150%] w-[108%] max-w-none -translate-y-1/2 select-none object-fill"
        draggable={false}
      />
      {children}
    </Tag>
  );
}
