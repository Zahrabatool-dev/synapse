"use client";

import { useState } from "react";
import { PencilDoodle } from "@/components/shared/doodles";

export function EditorDemoCard() {
  const [text, setText] = useState(
    "The best ideas rarely arrive fully formed.\n\nThey start as a fragment - a half-sentence, a question, a thing you overheard. Synapse holds that fragment, then quietly connects it to everything else you've written."
  );

  return (
    <div className="group relative flex h-full min-h-[420px] flex-col overflow-hidden sticky-card rounded-2xl border border-black/5 bg-white p-1.5">
      <div className="flex items-center justify-between border-b border-border/60 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="h-2.5 w-2.5 rounded-full bg-[#f0654a]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#e8a100]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[#0e9594]" />
        </div>
        <div className="flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-xs text-primary">
          <PencilDoodle className="h-4 w-4" />
          <span className="font-mono">Live editor</span>
        </div>
      </div>

      <div className="flex flex-1 flex-col px-6 py-6">
        <p className="mb-4 text-xs font-mono uppercase tracking-wider text-muted-foreground">
          Untitled note
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          className="min-h-[220px] flex-1 resize-none bg-transparent text-lg leading-relaxed text-foreground placeholder:text-muted-foreground focus:outline-none"
          placeholder="Start typing..."
        />
        <p className="mt-4 text-xs text-muted-foreground">
          Try editing this. It is a real, working editor, and nothing you type here is saved.
        </p>
      </div>
    </div>
  );
}