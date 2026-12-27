"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { PencilDoodle } from "@/components/shared/doodles";

export default function NewNotePage() {
  const router = useRouter();
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    async function createNote() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.replace("/login");
        return;
      }

      const res = await fetch("/api/notes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ title: "Untitled" }),
      });

      if (!res.ok) {
        toast.error("Couldn't create note. Try again.");
        router.replace("/dashboard");
        return;
      }

      const note = await res.json();
      router.replace(`/notes/${note.id}`);
    }

    createNote();
  }, [router]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <PencilDoodle className="mb-4 h-20 w-20 text-primary" />
      <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" />
        Creating your note...
      </p>
      <p className="mt-1 text-sm text-muted-foreground">A fresh page is on its way.</p>
    </div>
  );
}