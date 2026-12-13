"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/events", label: "Events" },
  { href: "/admin/members", label: "Club sign-ups" },
  { href: "/admin/messages", label: "Messages" },
  { href: "/admin/gallery", label: "Gallery" },
  { href: "/admin/content", label: "Site words" },
];

export function AdminNav() {
  const path = usePathname();
  const active = (h: string) => (h === "/admin" ? path === "/admin" : path.startsWith(h));
  return (
    <nav aria-label="Organizer" className="mx-auto max-w-6xl overflow-x-auto px-5 sm:px-8">
      <ul className="flex min-w-max gap-1">
        {ITEMS.map((i) => (
          <li key={i.href}>
            <Link
              href={i.href}
              aria-current={active(i.href) ? "page" : undefined}
              className="block border-b-2 border-transparent px-3 py-3 text-[0.78rem] font-semibold tracking-[0.14em] text-navy-soft uppercase hover:text-navy aria-[current=page]:border-navy aria-[current=page]:text-navy"
            >
              {i.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
