"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { SynapseLogo } from "@/components/shared/logo";

export function Navbar() {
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
          <a
            href="#demo"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            Try Demo
          </a>
          <a
            href="#features"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-primary"
          >
            Features
          </a>
        </nav>

        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm" asChild className="font-bold">
            <Link href="/login">Log in</Link>
          </Button>
          <Button size="sm" asChild className="font-bold">
            <Link href="/signup">Sign up free</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
