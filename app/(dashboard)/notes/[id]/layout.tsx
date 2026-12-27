import type { Metadata } from "next";

export const metadata: Metadata = { title: "Note editor" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
