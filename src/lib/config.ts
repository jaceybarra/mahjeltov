import "server-only";

/**
 * Environment configuration. Everything the site needs from the outside
 * world is read here, so there is one place to look when deploying.
 */
const env = (k: string) => {
  const v = process.env[k];
  return v && v.trim() ? v.trim() : undefined;
};

export const config = {
  siteUrl: (env("NEXT_PUBLIC_SITE_URL") ?? "http://localhost:3000").replace(/\/$/, ""),
  supabase: {
    url: env("NEXT_PUBLIC_SUPABASE_URL"),
    serviceRoleKey: env("SUPABASE_SERVICE_ROLE_KEY"),
  },
  email: {
    resendApiKey: env("RESEND_API_KEY"),
    from: env("EMAIL_FROM"), // e.g. "Mahjletov <hello@mahjletov.com>"
    replyTo: env("EMAIL_REPLY_TO"),
    organizerInbox: env("ORGANIZER_EMAIL"), // receives contact messages & signup alerts
  },
  admin: {
    emails: (env("ADMIN_EMAILS") ?? "").split(",").map((e) => e.trim().toLowerCase()).filter(Boolean),
    devPassword: env("ADMIN_PASSWORD"),
    sessionSecret: env("SESSION_SECRET"),
  },
  stripe: {
    secretKey: env("STRIPE_SECRET_KEY"), // sk_test_… while testing, sk_live_… when real
    webhookSecret: env("STRIPE_WEBHOOK_SECRET"), // whsec_… from the Stripe webhook endpoint
    // Local testing only: point at a mock server. Ignored in production.
    apiBase: process.env.NODE_ENV === "production" ? "https://api.stripe.com" : env("STRIPE_API_BASE") ?? "https://api.stripe.com",
  },
  cronSecret: env("CRON_SECRET"),
  isProduction: process.env.NODE_ENV === "production",
};

/** Supabase holds the real data once both values are present. */
export const isSupabaseConfigured = Boolean(config.supabase.url && config.supabase.serviceRoleKey);

/** Emails are only ever sent when Resend is configured; never simulated. */
export const isEmailConfigured = Boolean(config.email.resendApiKey && config.email.from);

/**
 * Development mode: no database credentials, so data lives in a local file
 * (.data/dev-store.json) seeded with clearly labelled sample events.
 */
export const isDevMode = !isSupabaseConfigured;

/** Online seat payments work only when both Stripe values are present. */
export const isPaymentsConfigured = Boolean(config.stripe.secretKey && config.stripe.webhookSecret);
