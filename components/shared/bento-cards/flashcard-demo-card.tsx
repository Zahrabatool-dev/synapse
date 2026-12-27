"use client";

import { CardsDoodle } from "@/components/shared/doodles";

export function FlashcardDemoCard() {
  return (
    <div className="flex h-full min-h-[200px] flex-col overflow-hidden sticky-card rounded-2xl border border-black/5 bg-sticky-pink p-5">
      <div className="mb-3 flex items-center gap-2 text-sm font-bold text-foreground">
        <CardsDoodle className="h-7 w-7" />
        <span>Study Mode</span>
      </div>

      <div className="group flex flex-1 items-center justify-center [perspective:1000px]" tabIndex={0} aria-label="Flashcard preview. Focus or hover to flip.">
        <div className="relative h-24 w-full max-w-[200px] transition-transform duration-500 [transform-style:preserve-3d] group-hover:[transform:rotateY(180deg)] group-focus-within:[transform:rotateY(180deg)]">
          <div className="absolute inset-0 flex items-center justify-center rounded-xl border border-black/5 bg-white px-4 text-center text-sm font-semibold text-foreground shadow-sm [backface-visibility:hidden]">
            What connects two notes?
          </div>
          <div className="absolute inset-0 flex items-center justify-center rounded-xl border border-primary/40 bg-primary px-4 text-center text-sm text-primary-foreground [backface-visibility:hidden] [transform:rotateY(180deg)]">
            A shared idea, tag, or link
          </div>
        </div>
      </div>

      <p className="text-center text-xs text-muted-foreground">Hover or tap to flip</p>
    </div>
  );
}