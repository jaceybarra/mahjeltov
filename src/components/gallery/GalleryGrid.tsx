"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronIcon, CloseIcon } from "@/components/brand/Icons";

export type GalleryItem = { id: string; url: string; alt: string; caption: string };

/** Editorial mosaic: the rhythm repeats every six photos. */
const SPANS = [
  "sm:col-span-2 sm:row-span-2",
  "",
  "",
  "sm:row-span-2",
  "",
  "sm:col-span-2",
];

export function GalleryGrid({ items, limit }: { items: GalleryItem[]; limit?: number }) {
  const shown = limit ? items.slice(0, limit) : items;
  const [index, setIndex] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const open = (i: number, el: HTMLElement) => {
    openerRef.current = el;
    setIndex(i);
  };
  const close = useCallback(() => setIndex(null), []);
  const step = useCallback((d: number) => setIndex((i) => (i === null ? i : (i + d + shown.length) % shown.length)), [shown.length]);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (index !== null && !dlg.open) dlg.showModal();
    if (index === null && dlg.open) {
      dlg.close();
      openerRef.current?.focus();
    }
  }, [index]);

  useEffect(() => {
    if (index === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") step(1);
      if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, step]);

  const current = index !== null ? shown[index] : null;

  return (
    <>
      <ul className="grid auto-rows-[220px] grid-cols-1 gap-4 sm:auto-rows-[200px] sm:grid-cols-3 lg:auto-rows-[240px]">
        {shown.map((p, i) => (
          <li key={p.id} className={SPANS[i % SPANS.length]}>
            <button
              type="button"
              onClick={(e) => open(i, e.currentTarget)}
              className="group relative block h-full w-full overflow-hidden border border-champagne/70 bg-paper p-1.5 text-left"
            >
              <span className="relative block h-full w-full overflow-hidden">
                <Image
                  src={p.url}
                  alt={p.alt}
                  fill
                  unoptimized={p.url.startsWith("/api/")}
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 66vw, 600px"
                  className="object-cover transition-transform duration-[1.2s] ease-[var(--ease-gentle)] group-hover:scale-[1.04]"
                />
              </span>
              <span className="sr-only">Open larger photo</span>
              {p.caption && (
                <span className="pointer-events-none absolute inset-x-1.5 bottom-1.5 bg-linear-to-t from-ink/70 to-ink/0 px-4 pb-3 pt-10 font-[family-name:var(--font-display)] text-lg italic text-cream opacity-0 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100">
                  {p.caption}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      <dialog
        ref={dialogRef}
        onClose={close}
        onClick={(e) => e.target === dialogRef.current && close()}
        aria-label={current ? `Photo ${index! + 1} of ${shown.length}` : "Photo viewer"}
        className="m-auto max-h-[100dvh] w-full max-w-5xl bg-transparent p-3 backdrop:bg-ink/85 sm:p-6"
      >
        {current && (
          <figure className="relative mx-auto flex flex-col items-center">
            <div className="frame-double w-full p-2 sm:p-3">
              <div className="relative h-[70dvh] w-full">
                <Image src={current.url} alt={current.alt} fill sizes="100vw" unoptimized={current.url.startsWith("/api/")} className="object-contain" />
              </div>
            </div>
            <figcaption className="mt-4 min-h-6 text-center font-[family-name:var(--font-display)] text-xl italic text-cream">
              {current.caption}
              <span className="ml-3 font-sans text-xs not-italic tracking-[0.2em] text-cream/70">
                {index! + 1} / {shown.length}
              </span>
            </figcaption>
            <button type="button" onClick={close} className="absolute -top-1 right-0 flex h-12 w-12 items-center justify-center bg-cream text-navy sm:-right-2 sm:-top-2" autoFocus>
              <CloseIcon />
              <span className="sr-only">Close</span>
            </button>
            {shown.length > 1 && (
              <div className="mt-4 flex gap-3">
                <button type="button" onClick={() => step(-1)} className="flex h-12 w-12 items-center justify-center border border-cream/50 text-cream hover:bg-cream hover:text-navy">
                  <ChevronIcon className="h-5 w-5 rotate-180" />
                  <span className="sr-only">Previous photo</span>
                </button>
                <button type="button" onClick={() => step(1)} className="flex h-12 w-12 items-center justify-center border border-cream/50 text-cream hover:bg-cream hover:text-navy">
                  <ChevronIcon className="h-5 w-5" />
                  <span className="sr-only">Next photo</span>
                </button>
              </div>
            )}
          </figure>
        )}
      </dialog>
    </>
  );
}
