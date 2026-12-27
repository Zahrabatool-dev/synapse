"use client";

import { EditorDemoCard } from "@/components/shared/bento-cards/editor-demo-card";
import { GraphPreviewCard } from "@/components/shared/bento-cards/graph-preview-card";
import { VoiceDemoCard } from "@/components/shared/bento-cards/voice-demo-card";
import { ChatPreviewCard } from "@/components/shared/bento-cards/chat-preview-card";
import { FlashcardDemoCard } from "@/components/shared/bento-cards/flashcard-demo-card";
import { TemplatesPreviewCard } from "@/components/shared/bento-cards/templates-preview-card";
import { BulbDoodle } from "@/components/shared/doodles";

export function BentoGrid() {
  return (
    <section id="features" className="scroll-mt-20 border-b border-border bg-[#fffdf5]">
      <div className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
        <div className="mb-12 flex max-w-2xl items-start gap-4">
          <BulbDoodle className="mt-1 hidden h-12 w-12 shrink-0 sm:block" />
          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-primary">
              Features
            </span>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
              Every note is a{" "}
              <span className="font-display font-normal italic text-primary">
                living
              </span>{" "}
              piece of your thinking
            </h2>
            <p className="mt-3 text-muted-foreground">
              Write, link, ask and study in one friendly place. The cards
              below show how each part feels. The editor is live, the rest
              are previews.
            </p>
          </div>
        </div>

        <div
          id="demo"
          className="grid scroll-mt-24 grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3"
        >
          <div className="lg:col-span-2 lg:row-span-2">
            <EditorDemoCard />
          </div>
          <GraphPreviewCard />
          <VoiceDemoCard />
          <ChatPreviewCard />
          <FlashcardDemoCard />
          <TemplatesPreviewCard />
        </div>
      </div>
    </section>
  );
}
