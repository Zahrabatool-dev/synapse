"use client";

import { useRef, useState } from "react";
import {
  Sparkles,
  Loader2,
  FileText,
  ChevronLeft,
  RotateCcw,
} from "lucide-react";
import { CardsDoodle, EmptyNotesDoodle } from "@/components/shared/doodles";
import { useNotes } from "@/lib/hooks/use-notes";
import { useFlashcards } from "@/lib/hooks/use-flashcards";
import { StudySession } from "@/components/shared/study-session";
import { toast } from "sonner";

type ViewState =
  | "picker"
  | "loading-cards"
  | "cards-error"
  | "empty-cards"
  | "session";

const STICKY = [
  "bg-sticky-purple",
  "bg-sticky-yellow",
  "bg-sticky-teal",
  "bg-sticky-coral",
  "bg-sticky-blue",
  "bg-sticky-pink",
];

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function StudyPage() {
  const {
    notes,
    loading: notesLoading,
    error: notesError,
    retry: retryNotes,
  } = useNotes();
  const {
    flashcards,
    generating,
    deletingId,
    error: cardsError,
    fetchFlashcards,
    generateFlashcards,
    deleteFlashcard,
    setFlashcards,
  } = useFlashcards();
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [view, setView] = useState<ViewState>("picker");
  const [sessionNonce, setSessionNonce] = useState(0);
  const [confirmingRegenerate, setConfirmingRegenerate] = useState(false);
  const selectedNoteIdRef = useRef<string | null>(null);

  async function handleSelectNote(noteId: string) {
    selectedNoteIdRef.current = noteId;
    setSelectedNoteId(noteId);
    setConfirmingRegenerate(false);
    setView("loading-cards");
    const { cards, error } = await fetchFlashcards(noteId);
    if (error) {
      setView("cards-error");
      return;
    }
    setSessionNonce((n) => n + 1);
    setView(cards.length > 0 ? "session" : "empty-cards");
  }

  async function handleRetryCards() {
    if (!selectedNoteId) return;
    await handleSelectNote(selectedNoteId);
  }

  async function handleGenerate() {
    if (!selectedNoteId) return;
    const noteIdAtStart = selectedNoteId;
    const { error } = await generateFlashcards(noteIdAtStart);
    if (selectedNoteIdRef.current !== noteIdAtStart) return;
    if (error) {
      toast.error(error);
      return;
    }
    setConfirmingRegenerate(false);
    setSessionNonce((n) => n + 1);
    setView("session");
    toast.success("New flashcards are ready");
  }

  async function handleDeleteCard(cardId: string): Promise<boolean> {
    const wasLastCard = flashcards.length === 1;
    const { error } = await deleteFlashcard(cardId);
    if (error) return false;
    toast.success("Card deleted");
    if (wasLastCard) setView("empty-cards");
    return true;
  }

  function handleBack() {
    selectedNoteIdRef.current = null;
    setSelectedNoteId(null);
    setFlashcards([]);
    setConfirmingRegenerate(false);
    setView("picker");
  }

  const selectedNote = notes.find((n) => n.id === selectedNoteId);

  // Stale hint: the note changed after the newest card was generated.
  const newestCardAt =
    flashcards.length > 0
      ? Math.max(...flashcards.map((c) => new Date(c.created_at).getTime()))
      : null;
  const noteUpdatedAt = selectedNote
    ? new Date(selectedNote.updated_at).getTime()
    : null;
  const cardsMayBeStale =
    newestCardAt !== null &&
    noteUpdatedAt !== null &&
    noteUpdatedAt > newestCardAt + 1000;

  const regeneratePanel = confirmingRegenerate && (
    <div className="mx-auto mb-6 max-w-xl rounded-2xl bg-sticky-yellow px-5 py-4 text-center">
      <p className="text-sm font-semibold text-foreground">
        Replace all {flashcards.length} existing{" "}
        {flashcards.length === 1 ? "card" : "cards"} for this note with a
        newly generated set? The current cards will be deleted and this
        cannot be undone.
      </p>
      <div className="mt-3 flex justify-center gap-3">
        <button
          onClick={() => void handleGenerate()}
          disabled={generating}
          className="flex items-center gap-2 rounded-xl btn-glossy px-4 py-2 text-sm font-bold text-white disabled:opacity-60"
        >
          {generating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {generating ? "Generating..." : "Yes, replace them"}
        </button>
        <button
          onClick={() => setConfirmingRegenerate(false)}
          disabled={generating}
          className="rounded-xl border border-black/5 bg-background px-4 py-2 text-sm font-bold text-foreground shadow-sm hover:bg-muted disabled:opacity-60"
        >
          Keep current cards
        </button>
      </div>
    </div>
  );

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
        <h1 className="text-center text-lg font-semibold text-foreground">
          {selectedNote?.title}
        </h1>
        {newestCardAt !== null && (
          <p className="mb-2 mt-1 text-center text-xs text-muted-foreground">
            Cards generated {formatDateTime(new Date(newestCardAt).toISOString())}
            {selectedNote &&
              `, note last updated ${formatDateTime(selectedNote.updated_at)}`}
          </p>
        )}
        {cardsMayBeStale && (
          <p className="mx-auto mb-4 max-w-xl rounded-xl bg-sticky-yellow px-4 py-3 text-center text-sm font-medium text-foreground">
            This note has changed since these cards were generated, so some
            cards may be out of date. Regenerate to replace them with a
            fresh set.
          </p>
        )}
        <div className="mb-6 flex justify-center">
          <button
            onClick={() => setConfirmingRegenerate(true)}
            disabled={generating || confirmingRegenerate}
            className="flex items-center gap-2 rounded-xl border border-black/5 bg-background px-4 py-2 text-sm font-bold text-foreground shadow-sm transition hover:bg-muted disabled:opacity-60"
          >
            <Sparkles className="h-4 w-4" />
            Regenerate flashcards (replaces current set)
          </button>
        </div>
        {regeneratePanel}
        <StudySession
          key={`${selectedNoteId}-${sessionNonce}`}
          cards={flashcards}
          deletingId={deletingId}
          onDeleteCard={handleDeleteCard}
          onRestart={() => setSessionNonce((n) => n + 1)}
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

  if (view === "cards-error") {
    return (
      <div className="mx-auto max-w-md">
        <button
          onClick={handleBack}
          className="mb-6 flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="h-4 w-4" />
          Choose a different note
        </button>
        <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-sticky-coral/40 px-6 py-16 text-center shadow-sm">
          <CardsDoodle className="mb-4 h-20 w-20 text-primary" />
          <h3 className="text-lg font-semibold text-foreground">
            Could not load flashcards
          </h3>
          <p className="mt-1 max-w-xs text-sm text-muted-foreground">
            {cardsError || "Something went wrong. Please try again."}
          </p>
          <button
            onClick={() => void handleRetryCards()}
            className="mt-6 flex items-center gap-2 rounded-xl btn-glossy px-5 py-2.5 text-sm font-bold text-white"
          >
            <RotateCcw className="h-4 w-4" />
            Try again
          </button>
        </div>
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
            onClick={() => void handleGenerate()}
            disabled={generating}
            className="mt-6 flex items-center gap-2 rounded-xl btn-glossy px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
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
      ) : notesError ? (
        <div className="mx-auto flex max-w-md flex-col items-center rounded-2xl border border-dashed border-border bg-sticky-coral/40 px-6 py-14 text-center shadow-sm">
          <EmptyNotesDoodle className="mb-4 h-20 w-20 text-primary" />
          <h3 className="text-lg font-semibold text-foreground">
            Could not load your notes
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">{notesError}</p>
          <button
            onClick={() => void retryNotes()}
            className="mt-6 flex items-center gap-2 rounded-xl btn-glossy px-5 py-2.5 text-sm font-bold text-white"
          >
            <RotateCcw className="h-4 w-4" />
            Try again
          </button>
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
              onClick={() => void handleSelectNote(note.id)}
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
