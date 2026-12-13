import "server-only";
import { brand } from "@/content/site";
import { config, isEmailConfigured } from "@/lib/config";
import { formatMoney } from "@/lib/money";
import { formatDate, formatDateTime, formatTimeRange } from "@/lib/time";
import type { ClubEvent, Registration } from "@/lib/types";

export type EmailOutcome = "sent" | "not-configured" | "failed";

/**
 * Send through Resend's HTTP API (no SDK needed). When Resend isn't
 * configured we DON'T pretend: the caller learns "not-configured" and the
 * page tells the visitor no email went out.
 */
export async function sendEmail(msg: { to: string; subject: string; html: string; text: string; replyTo?: string }): Promise<EmailOutcome> {
  if (!isEmailConfigured) {
    if (!config.isProduction) console.info(`[email not sent: Resend not configured] to=${msg.to} subject="${msg.subject}"`);
    return "not-configured";
  }
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${config.email.resendApiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: config.email.from,
        to: [msg.to],
        subject: msg.subject,
        html: msg.html,
        text: msg.text,
        reply_to: msg.replyTo ?? config.email.replyTo,
      }),
    });
    if (!res.ok) {
      console.error("Resend error", res.status, await res.text().catch(() => ""));
      return "failed";
    }
    return "sent";
  } catch (err) {
    console.error("Email send failed", err);
    return "failed";
  }
}

/* ---------------------------- templates ---------------------------------- */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
const nl2br = (s: string) => esc(s).replace(/\n/g, "<br>");

/** Invitation-style shell: ivory card, gold double rule, navy type. */
function shell(opts: { preheader: string; script: string; heading: string; body: string; button?: { href: string; label: string } }) {
  const btn = opts.button
    ? `<tr><td align="center" style="padding:26px 0 6px"><a href="${esc(opts.button.href)}" style="display:inline-block;background:#214A73;color:#FAF9F5;text-decoration:none;font:600 12px/1 Arial,Helvetica,sans-serif;letter-spacing:3px;text-transform:uppercase;padding:16px 28px;border:1px solid #214A73">${esc(opts.button.label)}</a></td></tr>`
    : "";
  return `<!doctype html><html><body style="margin:0;padding:0;background:#EAF1F8">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(opts.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EAF1F8;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border:1px solid #D5B37B">
<tr><td style="padding:8px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E6D3AE">
<tr><td align="center" style="padding:34px 28px 8px">
<div style="font:500 11px/1.6 Arial,Helvetica,sans-serif;letter-spacing:4px;color:#214A73;text-transform:uppercase">Traverse Mountain Mahjong Club</div>
<div style="font:italic 40px/1.1 Georgia,'Times New Roman',serif;color:#214A73;margin-top:10px">${esc(opts.script)}</div>
<div style="width:120px;height:1px;background:#D5B37B;margin:16px auto 0"></div>
<div style="font:600 21px/1.3 Georgia,'Times New Roman',serif;color:#214A73;letter-spacing:1px;text-transform:uppercase;margin-top:18px">${esc(opts.heading)}</div>
</td></tr>
<tr><td style="padding:10px 34px 8px;font:15px/1.7 Arial,Helvetica,sans-serif;color:#052643">${opts.body}</td></tr>
${btn}
<tr><td align="center" style="padding:26px 28px 34px">
<div style="width:180px;height:1px;background:#D5B37B;margin:0 auto 14px"></div>
<div style="font:italic 15px/1.5 Georgia,'Times New Roman',serif;color:#214A73">${esc(brand.tagline)}</div>
<div style="font:italic 13px/1.5 Georgia,'Times New Roman',serif;color:#3B5F84;margin-top:6px">${esc(brand.motto)}</div>
</td></tr>
</table></td></tr></table>
</td></tr></table></body></html>`;
}

function eventBlock(e: ClubEvent, opts: { includeAddress: boolean; paid?: Registration }) {
  const loc = opts.includeAddress && e.privateLocation ? e.privateLocation : e.publicLocation || "Shared with confirmed guests";
  const row = (k: string, v: string) =>
    `<tr><td style="padding:6px 14px 6px 0;font:600 11px/1.5 Arial,Helvetica,sans-serif;letter-spacing:2px;text-transform:uppercase;color:#3B5F84;vertical-align:top;white-space:nowrap">${k}</td><td style="padding:6px 0;font:15px/1.5 Arial,Helvetica,sans-serif;color:#052643">${v}</td></tr>`;
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:18px auto;border-top:1px solid #E6D3AE;border-bottom:1px solid #E6D3AE;padding:10px 0">
${row("Event", esc(e.title))}${row("Date", esc(formatDate(e.startsAt)))}${row("Time", esc(formatTimeRange(e.startsAt, e.endsAt)) + " (Mountain Time)")}${row("Where", nl2br(loc))}${e.whatToBring ? row("Bring", nl2br(e.whatToBring)) : ""}${opts.paid ? row("Paid", esc(paidLine(opts.paid))) : e.price ? row("Cost", esc(e.price)) : ""}
</table>`;
}

const paidLine = (r: Registration) => `${formatMoney(r.amountCents ?? 0)}${r.paidAt ? ` on ${formatDate(r.paidAt)}` : ""}, by card through Stripe`;
const manageUrl = (r: Registration) => `${config.siteUrl}/rsvp/${r.token}`;
const eventText = (e: ClubEvent, includeAddress: boolean) =>
  [
    `${e.title}`,
    `${formatDate(e.startsAt)}, ${formatTimeRange(e.startsAt, e.endsAt)} (Mountain Time)`,
    `Where: ${includeAddress && e.privateLocation ? e.privateLocation : e.publicLocation || "Shared with confirmed guests"}`,
    e.whatToBring && `Bring: ${e.whatToBring}`,
    e.price && `Cost: ${e.price}`,
  ].filter(Boolean).join("\n");

export type RsvpEmailKind = "confirmed" | "waitlisted" | "promoted" | "offered" | "cancelled";

export function rsvpEmail(kind: RsvpEmailKind, e: ClubEvent, r: Registration, opts: { refundedCents?: number; refundPending?: boolean } = {}) {
  const includeAddress = (kind === "confirmed" || kind === "promoted") && e.shareLocationOnConfirm;
  const hi = `<p>Dear ${esc(r.firstName)},</p>`;
  const link = manageUrl(r);
  switch (kind) {
    case "confirmed":
    case "promoted": {
      const lead = kind === "promoted"
        ? "Good news: a seat opened up and it's yours! You've been moved from the waitlist to the guest list."
        : "Your seat is saved. We're so glad you're joining us.";
      return {
        subject: kind === "promoted" ? `A seat opened up: ${e.title}` : `You're confirmed: ${e.title}`,
        html: shell({
          preheader: `${formatDate(e.startsAt)} · ${formatTimeRange(e.startsAt, e.endsAt)}`,
          script: kind === "promoted" ? "A Seat for You!" : "See You Soon!",
          heading: e.title,
          body: `${hi}<p>${lead}</p>${eventBlock(e, { includeAddress, paid: r.paymentStatus === "paid" ? r : undefined })}${includeAddress ? `<p style="font-size:13px;color:#3B5F84">Please keep the address to yourself: it's someone's home.</p>` : ""}<p>Plans change? Use the button below to view or cancel your reservation so someone on the waitlist can take your seat.</p>`,
          button: { href: link, label: "View my reservation" },
        }),
        text: `Dear ${r.firstName},\n\n${lead}\n\n${eventText(e, includeAddress)}${r.paymentStatus === "paid" ? `\nPaid: ${paidLine(r)}` : ""}\n\nView or cancel your reservation: ${link}\n\n${brand.tagline}`,
      };
    }
    case "offered": {
      const amount = formatMoney(r.amountCents ?? e.seatPriceCents ?? 0);
      const until = r.holdExpiresAt ? formatDateTime(r.holdExpiresAt) : "soon";
      const lead = `A seat is being held for you! To make it yours, pay ${amount} by ${until} (Mountain Time). If payment isn't made by then, the seat goes to the next person waiting.`;
      return {
        subject: `A seat is held for you: ${e.title}`,
        html: shell({
          preheader: `Pay ${amount} by ${until} to confirm your seat.`,
          script: "A Seat for You!",
          heading: e.title,
          body: `${hi}<p>${esc(lead)}</p>${eventBlock(e, { includeAddress: false })}<p style="font-size:13px;color:#3B5F84">You'll pay securely on Stripe's checkout page. Card details never touch our website.</p>`,
          button: { href: link, label: `Pay ${amount} & confirm` },
        }),
        text: `Dear ${r.firstName},\n\n${lead}\n\n${eventText(e, false)}\n\nPay and confirm your seat: ${link}`,
      };
    }
    case "waitlisted":
      return {
        subject: `You're on the waitlist: ${e.title}`,
        html: shell({
          preheader: "We'll let you know if a seat opens up.",
          script: "On the Waitlist",
          heading: e.title,
          body: `${hi}<p>Every seat is currently taken, so you're on the waitlist. If a seat opens up, you'll be moved in automatically, in the order people joined, and we'll email you with the details.</p>${eventBlock(e, { includeAddress: false })}`,
          button: { href: link, label: "View or leave the waitlist" },
        }),
        text: `Dear ${r.firstName},\n\nEvery seat is currently taken, so you're on the waitlist. If a seat opens up you'll be moved in automatically and we'll email you.\n\n${eventText(e, false)}\n\nView or leave the waitlist: ${link}`,
      };
    case "cancelled": {
      const refund = opts.refundedCents
        ? `A refund of ${formatMoney(opts.refundedCents)} has been issued to your card. Refunds usually take 5 to 10 business days to appear.`
        : opts.refundPending
          ? "Your payment was not refunded automatically. The organizer has been told and will be in touch."
          : "";
      return {
        subject: `Reservation cancelled: ${e.title}`,
        html: shell({
          preheader: "Your reservation has been cancelled.",
          script: "We'll Miss You",
          heading: e.title,
          body: `${hi}<p>Your reservation for ${esc(e.title)} on ${esc(formatDate(e.startsAt))} has been cancelled. Thank you for letting us know, as it helps someone else take your seat.</p>${refund ? `<p>${esc(refund)}</p>` : ""}<p>We hope to see you at the next one.</p>`,
          button: { href: `${config.siteUrl}/events`, label: "See upcoming events" },
        }),
        text: `Dear ${r.firstName},\n\nYour reservation for ${e.title} on ${formatDate(e.startsAt)} has been cancelled.${refund ? ` ${refund}` : ""} We hope to see you at the next one.\n\n${config.siteUrl}/events`,
      };
    }
  }
}

export function welcomeEmail(firstName: string) {
  return {
    subject: "Welcome to Mahjletov",
    html: shell({
      preheader: "There's a seat for you at our table.",
      script: "Welcome!",
      heading: "There's a Seat for You",
      body: `<p>Dear ${esc(firstName)},</p><p>Thank you for joining the Mahjletov list. We'll be in touch when new socials and gatherings are posted.</p><p>In the meantime, you can see what's coming up on our events page.</p>`,
      button: { href: `${config.siteUrl}/events`, label: "Upcoming events" },
    }),
    text: `Dear ${firstName},\n\nThank you for joining the Mahjletov list. We'll be in touch when new socials and gatherings are posted.\n\nUpcoming events: ${config.siteUrl}/events`,
  };
}

export function organizerNotice(subject: string, lines: [string, string][]) {
  const body = `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:10px 0">${lines
    .map(([k, v]) => `<tr><td style="padding:5px 14px 5px 0;font:600 11px/1.5 Arial;letter-spacing:2px;text-transform:uppercase;color:#3B5F84;vertical-align:top">${esc(k)}</td><td style="padding:5px 0;font:15px/1.5 Arial;color:#052643">${nl2br(v)}</td></tr>`)
    .join("")}</table>`;
  return {
    subject,
    html: shell({ preheader: subject, script: "A Note for You", heading: subject, body, button: { href: `${config.siteUrl}/admin`, label: "Open the dashboard" } }),
    text: `${subject}\n\n${lines.map(([k, v]) => `${k}: ${v}`).join("\n")}\n\n${config.siteUrl}/admin`,
  };
}

export function eventCancelledEmail(e: ClubEvent, r: Registration, note: string, refundLine = "") {
  return {
    subject: `Cancelled: ${e.title} on ${formatDate(e.startsAt)}`,
    html: shell({
      preheader: "We're sorry to say this gathering has been cancelled.",
      script: "With Our Apologies",
      heading: e.title,
      body: `<p>Dear ${esc(r.firstName)},</p><p>We're sorry to let you know that ${esc(e.title)} on ${esc(formatDate(e.startsAt))} has been cancelled.</p>${note ? `<p>${nl2br(note)}</p>` : ""}${refundLine ? `<p>${esc(refundLine)}</p>` : ""}<p>We hope to see you at the next one.</p>`,
      button: { href: `${config.siteUrl}/events`, label: "See upcoming events" },
    }),
    text: `Dear ${r.firstName},\n\nWe're sorry to let you know that ${e.title} on ${formatDate(e.startsAt)} has been cancelled.\n${note ? `\n${note}\n` : ""}${refundLine ? `\n${refundLine}\n` : ""}\nUpcoming events: ${config.siteUrl}/events`,
  };
}

/** Payment arrived after the hold ended and the seat was gone: refunded. */
export function paymentNoSeatEmail(e: ClubEvent, r: Registration, refunded: boolean) {
  const amount = formatMoney(r.amountCents ?? 0);
  const what = refunded
    ? `Your ${amount} payment has been refunded in full. Refunds usually take 5 to 10 business days to appear.`
    : `We're refunding your ${amount} payment; the organizer has been told and will make sure it goes through.`;
  return {
    subject: `About your payment: ${e.title}`,
    html: shell({
      preheader: "Your payment came through after the seat had been released.",
      script: "Our Apologies",
      heading: e.title,
      body: `<p>Dear ${esc(r.firstName)},</p><p>Your payment came through after your seat hold had ended, and the seat had already gone to someone else. We're so sorry.</p><p>${esc(what)}</p>`,
      button: { href: `${config.siteUrl}/events/${e.slug}`, label: "See the event" },
    }),
    text: `Dear ${r.firstName},\n\nYour payment came through after your seat hold had ended, and the seat had already gone to someone else. We're so sorry.\n\n${what}\n\n${config.siteUrl}/events/${e.slug}`,
  };
}

export function eventCancelledRefundLine(cents: number) {
  return `Your ${formatMoney(cents)} seat payment has been refunded. Refunds usually take 5 to 10 business days to appear.`;
}
