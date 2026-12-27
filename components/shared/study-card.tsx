"use client";

import { RotateCw } from "lucide-react";
import type { Flashcard } from "@/lib/hooks/use-flashcards";

interface StudyCardProps {
  card: Flashcard;
  flipped: boolean;
  onFlip: () => void;
}

export function StudyCard({ card, flipped, onFlip }: StudyCardProps) {
  return (
    <button
      type="button"
      onClick={onFlip}
      className="group w-full [perspective:1600px]"
      aria-label={flipped ? "Show question" : "Reveal answer"}
      aria-pressed={flipped}
    >
      <div
        className={`relative h-72 w-full transition-transform duration-500 [transform-style:preserve-3d] sm:h-80 ${
          flipped ? "[transform:rotateY(180deg)]" : ""
        }`}
      >
        {/* Front */}
        <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-black/5 bg-sticky-yellow p-8 text-center shadow-sm [backface-visibility:hidden]">
          <span className="mb-4 rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-foreground">
            Question
          </span>
          <p className="text-lg font-semibold leading-relaxed text-foreground sm:text-xl">
            {card.question}
          </p>
          <span className="mt-6 flex items-center gap-1.5 text-xs font-medium text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
            <RotateCw className="h-3 w-3" />
            Click to reveal answer
          </span>
        </div>

        {/* Back */}
        <div className="absolute inset-0 flex flex-col items-center justify-center rounded-2xl border border-black/5 bg-sticky-purple p-8 text-center shadow-sm [backface-visibility:hidden] [transform:rotateY(180deg)]">
          <span className="mb-4 rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-foreground">
            Answer
          </span>
          <p className="text-lg font-semibold leading-relaxed text-foreground sm:text-xl">
            {card.answer}
          </p>
        </div>
      </div>
    </button>
  );
}