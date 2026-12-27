"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  FileText,
  Network,
  MessageSquare,
  GraduationCap,
  LayoutTemplate,
  Search,
  Settings,
  PlusCircle,
} from "lucide-react";
import { SynapseLogo } from "@/components/shared/logo";
import { ProfileAvatar } from "@/components/shared/profile-avatar";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Notes", icon: FileText },
  { href: "/graph", label: "Graph", icon: Network },
  { href: "/chat", label: "Chat", icon: MessageSquare },
  { href: "/study", label: "Study", icon: GraduationCap },
  { href: "/templates", label: "Templates", icon: LayoutTemplate },
  { href: "/search", label: "Search", icon: Search },
];


export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden h-screen w-60 shrink-0 flex-col border-r border-border bg-card lg:flex">
      <div className="flex items-center gap-2.5 px-5 py-5">
        <SynapseLogo size={28} />
        <span className="text-base font-bold tracking-tight text-foreground">
          Synapse
        </span>
      </div>

      <div className="px-3">
        <Link
          href="/notes/new"
          className="btn-glossy flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold"
        >
          <PlusCircle className="h-4 w-4" />
          New note
        </Link>
      </div>

      <nav className="mt-6 flex-1 space-y-0.5 px-3">
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "bg-accent-soft font-bold text-primary"
                  : "text-muted-foreground hover:bg-accent-soft/50 hover:text-foreground"
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-border px-3 py-3">
        <Link
          href="/settings"
          className="flex items-center gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-accent-soft/50"
          aria-label="Your profile and avatar settings"
        >
          <ProfileAvatar size={34} />
          <span className="min-w-0">
            <span className="block text-sm font-bold text-foreground">
              Your profile
            </span>
            <span className="block text-xs font-medium text-muted-foreground">
              Avatar and account
            </span>
          </span>
        </Link>
        <Link
          href="/settings"
          className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors ${
            pathname === "/settings"
              ? "bg-accent-soft font-bold text-primary"
              : "text-muted-foreground hover:bg-accent-soft/50 hover:text-foreground"
          }`}
        >
          <Settings className="h-4 w-4" />
          Settings
        </Link>
      </div>
    </aside>
  );
}