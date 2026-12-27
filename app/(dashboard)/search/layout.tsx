import type { Metadata } from "next";

export const metadata: Metadata = { title: "Search notes" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
