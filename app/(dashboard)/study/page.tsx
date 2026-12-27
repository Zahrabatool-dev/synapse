"use client";

import { useState } from "react";
import { Sparkles, Loader2, FileText, ChevronLeft } from "lucide-react";
import { CardsDoodle, EmptyNotesDoodle } from "@/components/shared/doodles";
import { useNotes } from "@/lib/hooks/use-notes";
import { useFlashcards } from "@/lib/hooks/use-flashcards";
import { StudySession } from "@/components/shared/study-session";
import { toast } from "sonner";

type ViewState = "picker" | "loading-cards" | "empty-cards" | "session";

const STICKY = [
  "bg-sticky-purple",
  "bg-sticky-yellow",
  "bg-sticky-teal",
  "bg-sticky-coral",
  "bg-sticky-blue",
  "bg-sticky-pink",
];

export default function StudyPage() {
  const { notes, loading: notesLoading } = useNotes();
  const {
    flashcards,
    generating,
    fetchFlashcards,
    generateFlashcards,
    setFlashcards,
  } = useFlashcards();
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [view, setView] = useState<ViewState>("picker");

  async function handleSelectNote(noteId: string) {
    setSelectedNoteId(noteId);
    setView("loading-cards");
    await fetchFlashcards(noteId);
    setView("empty-cards");
  }

  async function handleGenerate() {
    if (!selectedNoteId) return;
    const { error } = await generateFlashcards(selectedNoteId);
    if (error) {
      toast.error(error);
      return;
    }
    setView("session");
  }

  function handleBack() {
    setSelectedNoteId(null);
    setFlashcards([]);
    setView("picker");
  }

  const selectedNote = notes.find((n) => n.id === selectedNoteId);

  // Jab flashcards fetch complete hon aur cards mil jayein, seedha session mein jump karo
  if (view === "empty-cards" && flashcards.length > 0) {
    setView("session");
  }

  if (view === "session" && flashcards.length > 0) {
    return (
      <div>
        <button
          onClick={handleBack}
          className="mb-6 flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Choose a different note
        </button>
        <h1 className="mb-6 text-center text-lg font-semibold text-foreground">
          {selectedNote?.title}
        </h1>
        <StudySession
          key={selectedNoteId}
          cards={flashcards}
          onRestart={() => setView("session")}
        />
      </div>
    );
  }

  if (view === "loading-cards") {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (view === "empty-cards" && selectedNote) {
    return (
      <div className="mx-auto max-w-md">
        <button
          onClick={handleBack}
          className="mb-6 flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Choose a different note
        </button>

        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-background px-6 py-16 text-center shadow-sm">
          <CardsDoodle className="mb-4 h-20 w-20 text-primary" />
          <h3 className="text-lg font-semibold text-foreground">
            No flashcards yet
          </h3>
          <p className="mt-1 max-w-xs text-sm text-muted-foreground">
            Turn &quot;{selectedNote.title}&quot; into flashcards, then flip through them at your own pace.
          </p>
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="mt-6 flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {generating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" />
                Generate Flashcards
              </>
            )}
          </button>
        </div>
      </div>
    );
  }

  // Default: note picker
  return (
    <div>
      <div className="mb-8 text-center">
        <CardsDoodle className="mx-auto mb-3 h-16 w-16 text-primary" />
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Study Mode
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a note, and we will turn it into flashcards for you.
        </p>
      </div>

      {notesLoading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : notes.length === 0 ? (
        <div className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-dashed border-border bg-background px-6 py-14 text-center shadow-sm">
          <EmptyNotesDoodle className="mb-4 h-20 w-20 text-primary" />
          <h3 className="text-lg font-semibold text-foreground">No notes to study yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Write your first note, then come back here to turn it into flashcards.
          </p>
        </div>
      ) : (
        <div className="mx-auto grid max-w-2xl grid-cols-1 gap-3 sm:grid-cols-2">
          {notes.map((note, i) => (
            <button
              key={note.id}
              onClick={() => handleSelectNote(note.id)}
              className={`flex items-center gap-3 rounded-2xl border border-black/5 p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow ${STICKY[i % STICKY.length]}`}
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/70">
                <FileText className="h-4 w-4 text-foreground" />
              </div>
              <span className="line-clamp-1 text-sm font-semibold text-foreground">
                {note.title}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}