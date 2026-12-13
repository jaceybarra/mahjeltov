import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/ui/PageHeader";

export const metadata: Metadata = { title: "Privacy", description: "How Mahjletov looks after the information you share with us.", alternates: { canonical: "/privacy" } };

export default function PrivacyPage() {
  return (
    <>
      <PageHeader eyebrow="Privacy" title="Your Information, Kept With Care" sprig={false} />
      <article className="prose-club mx-auto max-w-2xl px-5 text-[1.05rem] leading-relaxed text-ink/90 sm:px-8">
        <p>Mahjletov is a small, local social club. This page explains, in plain language, what we collect through this website and how we use it.</p>
        <h3>What we collect</h3>
        <ul>
          <li><strong>When you join the club:</strong> your name, email, optional phone number, experience level, interests, how you&rsquo;d like to be contacted, and any note you add.</li>
          <li><strong>When you RSVP:</strong> your name, email, optional phone number and experience level, and any note for the host.</li>
          <li><strong>When you send a message:</strong> your name, email and message.</li>
          <li><strong>When you pay for a seat:</strong> payment is made on Stripe&rsquo;s secure checkout page. Your card details go to Stripe, never to this website or the club. We keep only a record that you paid, the amount and Stripe&rsquo;s reference number, so we can confirm your seat or issue a refund.</li>
        </ul>
        <h3>How we use it</h3>
        <ul>
          <li>To manage gatherings: guest lists, waitlists and confirmations.</li>
          <li>To contact you about club news and events, only in the ways you chose.</li>
          <li>We never sell your information or share it with advertisers.</li>
        </ul>
        <h3>Addresses and privacy at gatherings</h3>
        <p>Some gatherings may be held in private homes. Those addresses are never shown publicly; they are shared only with confirmed guests. Please keep them private.</p>
        <h3>Where it&rsquo;s stored</h3>
        <p>Information is stored securely with our website&rsquo;s database provider and is visible only to the club organizer. Emails are delivered by an email service provider on our behalf, and card payments are processed by Stripe under its own privacy policy. The website does not use advertising or tracking cookies; a single security cookie is used only when the organizer signs in.</p>
        <h3>Your choices</h3>
        <p>You can cancel an RSVP at any time from the link in your confirmation. To be removed from the club list, or to see or correct the information we hold about you, just <Link href="/contact">send us a note</Link>.</p>
        <p className="text-sm text-navy-soft">Photos in our gallery are shared with the permission of the people in them. If you&rsquo;d like a photo removed, let us know and we&rsquo;ll take it down.</p>
      </article>
    </>
  );
}
