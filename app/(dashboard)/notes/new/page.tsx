"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { PencilDoodle } from "@/components/shared/doodles";

export default function NewNotePage() {
  const router = useRouter();
  const startedAttempt = useRef(0);
  const [attempt, setAttempt] = useState(1);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (startedAttempt.current === attempt) return;
    startedAttempt.current = attempt;

    async function createNote() {
      try {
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
          const data = await res.json().catch(() => ({}));
          const message =
            data.error || "Could not create your note. Please try again.";
          setError(message);
          toast.error(message);
          return;
        }

        const note = await res.json();
        if (!note?.id) {
          setError("Could not create your note. Please try again.");
          return;
        }
        router.replace(`/notes/${note.id}`);
      } catch {
        const message =
          "Could not create your note. Check your connection and try again.";
        setError(message);
        toast.error(message);
      }
    }

    void createNote();
  }, [router, attempt]);

  if (error) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
        <PencilDoodle className="mb-4 h-20 w-20 text-primary" />
        <h2 className="text-lg font-semibold text-foreground">
          Could not create your note
        </h2>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{error}</p>
        <div className="mt-6 flex gap-3">
          <button
            onClick={() => {
              setError(null);
              setAttempt((a) => a + 1);
            }}
            className="flex items-center gap-2 rounded-xl btn-glossy px-5 py-2.5 text-sm font-bold text-white"
          >
            <RotateCcw className="h-4 w-4" />
            Try again
          </button>
          <Link
            href="/dashboard"
            className="rounded-xl border border-black/5 bg-background px-5 py-2.5 text-sm font-bold text-foreground shadow-sm hover:bg-muted"
          >
            Back to notes
          </Link>
        </div>
      </div>
    );
  }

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
