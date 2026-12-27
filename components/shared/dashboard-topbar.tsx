"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Search, LogOut } from "lucide-react";
import { MobileNav } from "@/components/shared/mobile-nav";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { ProfileAvatar } from "@/components/shared/profile-avatar";
import { supabase } from "@/lib/supabase";
import type { User } from "@supabase/supabase-js";

export function DashboardTopbar() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user));
  }, []);

  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    
      <header className="flex h-16 items-center justify-between border-b border-border bg-background px-6">
      <div className="flex items-center gap-3">
        <MobileNav />
        <button
          type="button"
          aria-label="Search notes"
          onClick={() => {
            const event = new KeyboardEvent("keydown", { key: "k", metaKey: true });
            window.dispatchEvent(event);
          }}
          className="flex w-48 items-center gap-2.5 rounded-full border border-border bg-sticky-yellow/60 px-3.5 py-2 text-sm font-semibold text-[#453f5c] transition-colors hover:border-primary/40 sm:w-72"
        >
          <Search className="h-3.5 w-3.5" />
          Search notes...
          <kbd className="ml-auto rounded border border-border bg-background px-1.5 py-0.5 font-mono text-xs font-semibold text-[#453f5c]">
            ⌘K
          </kbd>
        </button>
      </div>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className="rounded-full transition-transform hover:scale-105"
            aria-label="Account menu"
          >
            <ProfileAvatar size={36} />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <div className="px-2 py-1.5 text-xs text-muted-foreground">
            {user?.email}
          </div>
          <DropdownMenuItem onClick={handleLogout} className="text-destructive">
            <LogOut className="mr-2 h-4 w-4" />
            Log out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}