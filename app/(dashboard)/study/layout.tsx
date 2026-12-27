import type { Metadata } from "next";

export const metadata: Metadata = { title: "Study mode" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
