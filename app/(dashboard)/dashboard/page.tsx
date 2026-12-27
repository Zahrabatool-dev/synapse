"use client";

import Link from "next/link";
import { PlusCircle, Loader2 } from "lucide-react";
import { EmptyNotesDoodle, PencilDoodle } from "@/components/shared/doodles";
import { useNotes } from "@/lib/hooks/use-notes";
import { NoteCard } from "@/components/shared/note-card";

export default function DashboardPage() {
  const { notes, loading, setNotes } = useNotes();

  function handleDeleted(id: string) {
    setNotes((prev) => prev.filter((n) => n.id !== id));
  }

  function handleRenamed(id: string, newTitle: string) {
    setNotes((prev) =>
      prev.map((n) => (n.id === id ? { ...n, title: newTitle } : n))
    );
  }

  return (
    <div>
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-foreground">
            <PencilDoodle className="h-8 w-8" />
            Your notes
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {loading
              ? "Loading..."
              : `${notes.length} note${notes.length === 1 ? "" : "s"}`}
          </p>
        </div>
        <Link
          href="/notes/new"
          className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold shadow-sm text-primary-foreground transition-opacity hover:opacity-90"
        >
          <PlusCircle className="h-4 w-4" />
          New note
        </Link>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : notes.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-primary/30 bg-sticky-yellow/40 px-6 py-20 text-center">
          <EmptyNotesDoodle className="mb-2 h-28 w-28" />
          <h3 className="text-lg font-bold text-foreground">No notes yet</h3>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            Start writing your first note, and Synapse will help you connect
            it to everything else you write.
          </p>
          <Link
            href="/notes/new"
            className="mt-6 flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold shadow-sm text-primary-foreground transition-opacity hover:opacity-90"
          >
            <PlusCircle className="h-4 w-4" />
            Create your first note
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 pt-2 sm:grid-cols-2 lg:grid-cols-3">
          {notes.map((note) => (
            <NoteCard
              key={note.id}
              note={note}
              onDeleted={handleDeleted}
              onRenamed={handleRenamed}
            />
          ))}
        </div>
      )}
    </div>
  );
}