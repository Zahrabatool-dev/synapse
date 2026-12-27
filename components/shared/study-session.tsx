"use client";

import { useEffect, useState, useCallback } from "react";
import { Check, Loader2, RotateCcw, Trash2 } from "lucide-react";
import { CardsDoodle } from "@/components/shared/doodles";
import { StudyCard } from "@/components/shared/study-card";
import type { Flashcard } from "@/lib/hooks/use-flashcards";

interface StudySessionProps {
  cards: Flashcard[];
  onRestart: () => void;
  /** Delete one card. Resolves true when the card is gone. */
  onDeleteCard?: (cardId: string) => Promise<boolean>;
  deletingId?: string | null;
}

export function StudySession({
  cards,
  onRestart,
  onDeleteCard,
  deletingId,
}: StudySessionProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [finished, setFinished] = useState(false);
  const [knownIds, setKnownIds] = useState<Set<string>>(new Set());
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(new Set());
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  // Clamp the index for display so deleting the last card in the list
  // never leaves the session pointing past the end.
  const safeIndex = Math.min(index, Math.max(cards.length - 1, 0));
  const current = cards[safeIndex];
  const isLastCard = safeIndex === cards.length - 1;
  // Count only cards that still exist, so deleted cards cannot make the
  // reviewed or known totals wrong.
  const reviewedCount = cards.filter((c) => reviewedIds.has(c.id)).length;
  const knownCount = cards.filter((c) => knownIds.has(c.id)).length;
  const isComplete = finished && cards.length > 0;

  const goNext = useCallback(() => {
    if (!current) return;
    setReviewedIds((prev) => new Set(prev).add(current.id));
    setConfirmingDelete(false);
    if (!isLastCard) {
      setIndex(safeIndex + 1);
      setFlipped(false);
    } else {
      setFinished(true);
    }
  }, [current, isLastCard, safeIndex]);

  const goPrev = useCallback(() => {
    if (safeIndex > 0) {
      setIndex(safeIndex - 1);
      setFlipped(false);
      setConfirmingDelete(false);
    }
  }, [safeIndex]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (finished) return;
      if (e.key === " ") {
        e.preventDefault();
        setFlipped((f) => !f);
      }
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [goNext, goPrev, finished]);

  function markKnown(known: boolean) {
    if (!current) return;
    setKnownIds((prev) => {
      const next = new Set(prev);
      if (known) next.add(current.id);
      else next.delete(current.id);
      return next;
    });
    goNext();
  }

  function handleRestart() {
    // Reset this session here as well as telling the parent, so restart
    // works even if the parent keeps the same cards mounted.
    setIndex(0);
    setFlipped(false);
    setFinished(false);
    setKnownIds(new Set());
    setReviewedIds(new Set());
    setConfirmingDelete(false);
    onRestart();
  }

  async function handleDeleteCurrent() {
    if (!current || !onDeleteCard) return;
    const deleted = await onDeleteCard(current.id);
    setConfirmingDelete(false);
    if (deleted) {
      setFlipped(false);
      // Stay on the same position: the next card slides into it. If the
      // deleted card was the last one, safeIndex clamps to the new end.
      setIndex(safeIndex);
    }
  }

  if (cards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <CardsDoodle className="mb-4 h-20 w-20 text-primary" />
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">
          No cards left
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Every card in this set has been deleted. Generate a new set to
          keep studying.
        </p>
      </div>
    );
  }

  if (isComplete) {
    const percent = Math.round((knownCount / cards.length) * 100);
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <CardsDoodle className="mb-4 h-20 w-20 text-primary" />
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">
          Session complete
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Nice work. You knew {knownCount} out of {cards.length} cards.
        </p>

        <div className="mt-6 h-2 w-64 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all duration-700"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{percent}% mastered</p>

        <button
          onClick={handleRestart}
          className="mt-8 flex items-center gap-2 rounded-xl btn-glossy px-5 py-2.5 text-sm font-bold text-white"
        >
          <RotateCcw className="h-4 w-4" />
          Study again
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl">
      <div className="mb-4 flex items-center justify-between text-xs font-semibold text-muted-foreground">
        <span>
          Card {safeIndex + 1} of {cards.length}
        </span>
        <span>{reviewedCount} reviewed</span>
      </div>

      <div className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${(reviewedCount / cards.length) * 100}%` }}
        />
      </div>

      {current && (
        <StudyCard card={current} flipped={flipped} onFlip={() => setFlipped((f) => !f)} />
      )}

      {flipped ? (
        <div className="mt-6 flex justify-center gap-3">
          <button
            onClick={() => markKnown(false)}
            className="flex items-center gap-2 rounded-xl border border-black/5 bg-sticky-coral px-5 py-2.5 text-sm font-bold text-foreground shadow-sm transition hover:-translate-y-0.5"
          >
            Still learning
          </button>
          <button
            onClick={() => markKnown(true)}
            className="flex items-center gap-2 rounded-xl btn-glossy px-5 py-2.5 text-sm font-bold text-white"
          >
            <Check className="h-4 w-4" />
            I knew this
          </button>
        </div>
      ) : (
        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={goPrev}
            disabled={safeIndex === 0}
            className="rounded-xl border border-black/5 bg-background px-4 py-2 text-sm font-bold text-foreground shadow-sm transition hover:bg-muted disabled:opacity-30"
          >
            Previous
          </button>
          <span className="text-xs text-muted-foreground">
            Press space to flip the card
          </span>
          <button
            onClick={goNext}
            className="rounded-xl border border-black/5 bg-background px-4 py-2 text-sm font-bold text-foreground shadow-sm transition hover:bg-muted"
          >
            Skip
          </button>
        </div>
      )}

      {onDeleteCard && current && (
        <div className="mt-8 flex justify-center">
          {confirmingDelete ? (
            <div className="flex flex-wrap items-center justify-center gap-2 text-sm">
              <span className="font-semibold text-foreground">
                Delete this card for good?
              </span>
              <button
                onClick={() => void handleDeleteCurrent()}
                disabled={deletingId === current.id}
                className="flex items-center gap-1.5 rounded-xl bg-destructive px-4 py-2 text-sm font-bold text-white hover:opacity-90 disabled:opacity-60"
              >
                {deletingId === current.id ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                Yes, delete it
              </button>
              <button
                onClick={() => setConfirmingDelete(false)}
                className="rounded-xl border border-black/5 bg-background px-4 py-2 text-sm font-bold text-foreground shadow-sm hover:bg-muted"
              >
                Keep it
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmingDelete(true)}
              className="flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-semibold text-muted-foreground hover:bg-sticky-coral hover:text-foreground"
            >
              <Trash2 className="h-4 w-4" />
              Delete this card
            </button>
          )}
        </div>
      )}
    </div>
  );
}
