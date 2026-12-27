"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Loader2, RotateCcw } from "lucide-react";
import { EmptyNotesDoodle } from "@/components/shared/doodles";
import { useNote } from "@/lib/hooks/use-note";
import { NoteEditor } from "@/components/shared/note-editor";

export default function NotePage() {
  const params = useParams<{ id: string }>();
  const { note, loading, notFound, error, retry } = useNote(params.id);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
        <EmptyNotesDoodle className="h-24 w-24 text-primary" />
        <h2 className="mt-4 text-lg font-semibold text-foreground">
          Could not load this note
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{error}</p>
        <div className="mt-6 flex gap-3">
          <button
            onClick={() => void retry()}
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

  if (notFound || !note) {
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center text-center">
        <EmptyNotesDoodle className="h-24 w-24 text-primary" />
        <h2 className="mt-4 text-lg font-semibold text-foreground">
          Note not found
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          It may have been deleted, or the link is incorrect. Your other notes are safe and waiting for you.
        </p>
        <Link
          href="/dashboard"
          className="mt-6 rounded-xl btn-glossy px-5 py-2.5 text-sm font-bold text-white"
        >
          Back to notes
        </Link>
      </div>
    );
  }

  // Keyed by id so moving to another note mounts a fresh editor
  // (and flushes the previous note) instead of reusing stale state.
  return <NoteEditor key={note.id} note={note} />;
}