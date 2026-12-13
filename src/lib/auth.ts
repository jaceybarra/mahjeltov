import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { config, isSupabaseConfigured } from "@/lib/config";

/**
 * Organizer sign-in.
 *  - With Supabase: the organizer has a Supabase Auth user (email + password)
 *    AND her email is listed in ADMIN_EMAILS. Both are checked.
 *  - Development mode: a single password (ADMIN_PASSWORD, or "mahjletov"
 *    locally when none is set). Never available in production without one.
 * The session is a signed, httpOnly cookie, checked on the server for every
 * admin page and every admin action.
 */
const COOKIE = "mj_admin";
const MAX_AGE = 60 * 60 * 12; // 12 hours

export const DEV_DEFAULT_PASSWORD = "mahjletov";

// Shared across module copies (pages and API routes are bundled separately in dev).
const devSecret = ((globalThis as { __mjDevSecret?: string }).__mjDevSecret ??= randomBytes(32).toString("hex"));
function secret() {
  if (config.admin.sessionSecret) return config.admin.sessionSecret;
  if (config.isProduction) throw new Error("SESSION_SECRET must be set in production.");
  return devSecret; // dev: sessions simply reset when the server restarts
}

const b64 = (s: string) => Buffer.from(s).toString("base64url");
const sign = (payload: string) => createHmac("sha256", secret()).update(payload).digest("base64url");

function safeEqual(a: string, b: string) {
  const A = Buffer.from(a), B = Buffer.from(b);
  return A.length === B.length && timingSafeEqual(A, B);
}

export type AdminSession = { email: string; exp: number };

export async function getAdminSession(): Promise<AdminSession | null> {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [payload, sig] = raw.split(".");
  if (!payload || !sig) return null;
  try {
    if (!safeEqual(sign(payload), sig)) return null;
    const s = JSON.parse(Buffer.from(payload, "base64url").toString()) as AdminSession;
    if (s.exp < Date.now() / 1000) return null;
    if (isSupabaseConfigured && !config.admin.emails.includes(s.email)) return null; // access revoked
    return s;
  } catch {
    return null;
  }
}

/** Call at the top of every admin page and admin server action. */
export async function requireAdmin(): Promise<AdminSession> {
  const s = await getAdminSession();
  if (!s) redirect("/admin/login");
  return s;
}

async function startSession(email: string) {
  const payload = b64(JSON.stringify({ email, exp: Math.floor(Date.now() / 1000) + MAX_AGE }));
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: config.isProduction,
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE,
  });
}

export async function endSession() {
  (await cookies()).delete(COOKIE);
}

export type LoginResult = { ok: true } | { ok: false; message: string };

export async function verifyAndLogin(emailRaw: string, password: string): Promise<LoginResult> {
  const email = emailRaw.trim().toLowerCase();
  const generic: LoginResult = { ok: false, message: "That email and password don't match. Please try again." };
  if (!email || !password) return generic;

  if (isSupabaseConfigured) {
    if (!config.admin.emails.includes(email)) return generic;
    const client = createClient(config.supabase.url!, config.supabase.serviceRoleKey!, { auth: { persistSession: false, autoRefreshToken: false } });
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error || data.user?.email?.toLowerCase() !== email) return generic;
    await startSession(email);
    return { ok: true };
  }

  const expected = config.admin.devPassword ?? (config.isProduction ? undefined : DEV_DEFAULT_PASSWORD);
  if (!expected) return { ok: false, message: "Sign-in isn't set up yet. Add ADMIN_PASSWORD (or connect Supabase)." };
  if (!safeEqual(password, expected)) return generic;
  await startSession(email);
  return { ok: true };
}
