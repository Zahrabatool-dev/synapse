"use client";

import { useEffect, useState, useCallback } from "react";
import { Check, RotateCcw } from "lucide-react";
import { CardsDoodle } from "@/components/shared/doodles";
import { StudyCard } from "@/components/shared/study-card";
import type { Flashcard } from "@/lib/hooks/use-flashcards";

interface StudySessionProps {
  cards: Flashcard[];
  onRestart: () => void;
}

export function StudySession({ cards, onRestart }: StudySessionProps) {
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [knownIds, setKnownIds] = useState<Set<string>>(new Set());
  const [reviewedIds, setReviewedIds] = useState<Set<string>>(new Set());

  const current = cards[index];
  const isLastCard = index === cards.length - 1;
  const isComplete = reviewedIds.size === cards.length && cards.length > 0;

  const goNext = useCallback(() => {
    if (!current) return;
    setReviewedIds((prev) => new Set(prev).add(current.id));
    if (!isLastCard) {
      setIndex((i) => i + 1);
      setFlipped(false);
    } else {
      setIndex((i) => i + 1);
    }
  }, [current, isLastCard]);

  const goPrev = useCallback(() => {
    if (index > 0) {
      setIndex((i) => i - 1);
      setFlipped(false);
    }
  }, [index]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === " ") {
        e.preventDefault();
        setFlipped((f) => !f);
      }
      if (e.key === "ArrowRight") goNext();
      if (e.key === "ArrowLeft") goPrev();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [goNext, goPrev]);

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

  if (isComplete) {
    const percent = Math.round((knownIds.size / cards.length) * 100);
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <CardsDoodle className="mb-4 h-20 w-20 text-primary" />
        <h2 className="text-2xl font-semibold tracking-tight text-foreground">
          Session complete
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Nice work. You knew {knownIds.size} out of {cards.length} cards.
        </p>

        <div className="mt-6 h-2 w-64 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary transition-all duration-700"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{percent}% mastered</p>

        <button
          onClick={onRestart}
          className="mt-8 flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white hover:opacity-90"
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
          Card {index + 1} of {cards.length}
        </span>
        <span>{reviewedIds.size} reviewed</span>
      </div>

      <div className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          className="h-full rounded-full bg-primary transition-all duration-300"
          style={{ width: `${(reviewedIds.size / cards.length) * 100}%` }}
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
            className="flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white hover:opacity-90"
          >
            <Check className="h-4 w-4" />
            I knew this
          </button>
        </div>
      ) : (
        <div className="mt-6 flex items-center justify-between">
          <button
            onClick={goPrev}
            disabled={index === 0}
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
    </div>
  );
}