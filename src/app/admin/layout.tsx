import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Organizer", template: "%s · Mahjletov Organizer" },
  robots: { index: false, follow: false },
};

export default function AdminRoot({ children }: { children: React.ReactNode }) {
  return <div className="min-h-screen bg-cream">{children}</div>;
}
