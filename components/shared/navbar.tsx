"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SynapseLogo } from "@/components/shared/logo";

const MOBILE_LINKS = [
  { href: "/#features", label: "Features" },
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/login", label: "Log in" },
];

export function Navbar() {
  const [open, setOpen] = useState(false);

  function scrollToFeatures(event: React.MouseEvent<HTMLAnchorElement>) {
    event.preventDefault();
    setOpen(false);
    document
      .getElementById("features")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.history.replaceState(null, "", "/#features");
  }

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
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <SynapseLogo />
          <span className="text-lg font-bold tracking-tight text-foreground">
            Synapse
          </span>
        </Link>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Main">
          <Link
            href="/#demo"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            Try Demo
          </Link>
          <a
            href="/#features"
            onClick={scrollToFeatures}
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            Features
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="sm"
            asChild
            className="hidden font-bold sm:inline-flex"
          >
            <Link href="/login">Log in</Link>
          </Button>
          <Button size="sm" asChild className="btn-glossy font-bold">
            <Link href="/signup">Sign up free</Link>
          </Button>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-accent-soft md:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav
          id="mobile-menu"
          aria-label="Mobile"
          className="border-t border-border bg-background px-6 py-4 md:hidden"
        >
          <ul className="space-y-1">
            {MOBILE_LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={
                    link.href === "/#features"
                      ? scrollToFeatures
                      : () => setOpen(false)
                  }
                  className="block rounded-xl px-3 py-2.5 text-base font-semibold text-foreground transition-colors hover:bg-accent-soft hover:text-primary"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          <Button
            asChild
            className="btn-glossy mt-3 h-11 w-full text-base font-bold"
          >
            <Link href="/signup" onClick={() => setOpen(false)}>
              Sign up free
            </Link>
          </Button>
        </nav>
      )}
    </header>
  );
}
