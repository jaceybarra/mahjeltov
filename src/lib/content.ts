import "server-only";
import { cache } from "react";
import { editableDefaults, type ContentKey } from "@/content/site";
import { getStore } from "@/lib/data/store";

export type SiteContent = Record<ContentKey, string>;

/** Editable site words: the organizer's saved text over the defaults. */
export const getSiteContent = cache(async (): Promise<SiteContent> => {
  const out = { ...editableDefaults } as SiteContent;
  try {
    const saved = await (await getStore()).getContent();
    for (const k of Object.keys(editableDefaults) as ContentKey[]) {
      if (typeof saved[k] === "string") out[k] = saved[k];
    }
  } catch (err) {
    console.error("Could not load site content; using defaults.", err);
  }
  return out;
});

/** Split stored text into paragraphs on blank lines. */
export const paragraphs = (s: string) => s.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
