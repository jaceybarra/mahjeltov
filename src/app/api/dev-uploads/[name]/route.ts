import { readFile } from "node:fs/promises";
import path from "node:path";
import { isDevMode } from "@/lib/config";
import { DEV_UPLOADS } from "@/lib/data/dev-store";

const TYPES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif" };

/** Serves gallery photos uploaded in development mode only. */
export async function GET(_req: Request, { params }: { params: Promise<{ name: string }> }) {
  if (!isDevMode) return new Response("Not found", { status: 404 });
  const { name } = await params;
  const safe = path.basename(name);
  const ext = safe.split(".").pop()?.toLowerCase() ?? "";
  if (!TYPES[ext] || safe !== name) return new Response("Not found", { status: 404 });
  try {
    const bytes = await readFile(path.join(DEV_UPLOADS, safe));
    return new Response(bytes, { headers: { "Content-Type": TYPES[ext], "Cache-Control": "public, max-age=3600" } });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
