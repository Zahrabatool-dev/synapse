"use client";

import { useEffect, useState } from "react";
import { ChatDoodle } from "@/components/shared/doodles";

interface Message {
  role: "user" | "ai";
  text: string;
}

const CONVERSATION: Message[] = [
  { role: "user", text: "What did I write about the Q3 launch?" },
  {
    role: "ai",
    text: "You noted the launch depends on the pricing review finishing first, from your launch note.",
  },
];

export function ChatPreviewCard() {
  const [visibleCount, setVisibleCount] = useState(0);

  useEffect(() => {
    if (visibleCount >= CONVERSATION.length) {
      const resetTimer = setTimeout(() => setVisibleCount(0), 2200);
      return () => clearTimeout(resetTimer);
    }
    const timer = setTimeout(
      () => setVisibleCount((prev) => prev + 1),
      visibleCount === 0 ? 500 : 1400
    );
    return () => clearTimeout(timer);
  }, [visibleCount]);

  return (
    <div className="flex h-full min-h-[200px] flex-col overflow-hidden sticky-card rounded-2xl border border-black/5 bg-sticky-blue p-5">
      <div className="mb-3 flex items-center gap-2 text-sm font-bold text-foreground">
        <ChatDoodle className="h-7 w-7" />
        <span>Chat with your notes</span>
      </div>

      <div className="flex flex-1 flex-col justify-end gap-2.5">
        {CONVERSATION.slice(0, visibleCount).map((msg, i) => (
          <div
            key={i}
            className={`animate-in fade-in slide-in-from-bottom-1 max-w-[90%] rounded-xl px-3.5 py-2 text-xs leading-relaxed duration-300 ${
              msg.role === "user"
                ? "self-end bg-primary text-primary-foreground"
                : "self-start bg-white text-foreground shadow-sm"
            }`}
          >
            {msg.text}
          </div>
        ))}
        {visibleCount === 1 && (
          <div className="self-start rounded-xl bg-white px-3.5 py-2.5 shadow-sm">
            <span className="flex gap-1">
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.15s]" />
              <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary" />
            </span>
          </div>
        )}
      </div>
    </div>
  );
}