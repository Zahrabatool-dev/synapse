"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { SynapseLogo } from "@/components/shared/logo";
import { ProfileAvatar } from "@/components/shared/profile-avatar";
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

const NAV_ITEMS = [
  { href: "/dashboard", label: "Notes", icon: FileText },
  { href: "/graph", label: "Graph", icon: Network },
  { href: "/chat", label: "Chat", icon: MessageSquare },
  { href: "/study", label: "Study", icon: GraduationCap },
  { href: "/templates", label: "Templates", icon: LayoutTemplate },
  { href: "/search", label: "Search", icon: Search },
];

export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    if (!open) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex h-9 w-9 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-accent-soft lg:hidden"
        aria-label="Open menu"
        aria-expanded={open}
        aria-controls="dashboard-mobile-menu"
      >
        <Menu className="h-5 w-5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-foreground/40"
            onClick={() => setOpen(false)}
          />
          <div
            id="dashboard-mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Dashboard menu"
            className="absolute left-0 top-0 flex h-full w-64 flex-col border-r border-border bg-card"
          >
            <div className="flex items-center justify-between px-4 py-4">
              <span className="flex items-center gap-2 text-base font-bold text-foreground">
                <SynapseLogo size={26} />
                Synapse
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:text-foreground"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="px-3">
              <Link
                href="/notes/new"
                onClick={() => setOpen(false)}
                className="btn-glossy flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold"
              >
                <PlusCircle className="h-4 w-4" />
                New note
              </Link>
            </div>

            <nav className="mt-6 flex-1 space-y-0.5 px-3" aria-label="Dashboard">
              {NAV_ITEMS.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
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
                onClick={() => setOpen(false)}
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
                onClick={() => setOpen(false)}
                aria-current={pathname === "/settings" ? "page" : undefined}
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
          </div>
        </div>
      )}
    </>
  );
}