"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { ChatDoodle } from "@/components/shared/doodles";
import { useChat } from "@/lib/hooks/use-chat";
import { useConversations } from "@/lib/hooks/use-conversations";
import { useNotes } from "@/lib/hooks/use-notes";
import { ChatMessage } from "@/components/shared/chat-message";
import { TypingIndicator } from "@/components/shared/typing-indicator";
import { ChatSidebar } from "@/components/shared/chat-sidebar";

export default function ChatPage() {
  const {
    conversations,
    loading: loadingConversations,
    error: conversationsError,
    createConversation,
    renameConversation,
    deleteConversation,
    refetch,
  } = useConversations();
  const [selectedId, setActiveId] = useState<string | null>(null);
  // Default to the most recent conversation until the user picks one.
  const activeId =
    selectedId && conversations.some((c) => c.id === selectedId)
      ? selectedId
      : (conversations[0]?.id ?? null);
  const { messages, isThinking, isLoadingHistory, historyError, retryHistory, sendMessage, retryMessage } =
    useChat(activeId);
  const { notes } = useNotes();
  const [input, setInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isThinking]);

  async function handleNewChat() {
    const conv = await createConversation();
    if (conv) setActiveId(conv.id);
    else toast.error("We could not start a new chat. Please try again.");
  }

  async function handleSubmit(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isThinking) return;

    let conversationId = activeId;
    if (!conversationId) {
      const conv = await createConversation();
      if (!conv) {
        toast.error("We could not start a new chat. Your message is still in the box below.");
        return;
      }
      conversationId = conv.id;
      setActiveId(conv.id);
    }

    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    await sendMessage(trimmed, conversationId);
    refetch();
  }

  async function handleDelete(id: string) {
    const deleted = await deleteConversation(id);
    if (!deleted) {
      toast.error("We could not delete that chat. Please try again.");
      return;
    }
    if (activeId === id) {
      const remaining = conversations.filter((c) => c.id !== id);
      setActiveId(remaining[0]?.id ?? null);
    }
  }

  const suggestions = notes.slice(0, 3).map((n) => `What did I write about "${n.title}"?`);

  if (loadingConversations) {
    return (
      <div className="flex h-[calc(100vh-8rem)] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="-m-6 flex h-[calc(100vh-4rem)]">
      <ChatSidebar
        conversations={conversations}
        activeId={activeId}
        onSelect={setActiveId}
        onNew={handleNewChat}
        onRename={renameConversation}
        onDelete={handleDelete}
        error={conversationsError}
        onRetry={refetch}
      />

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-6">
        {isLoadingHistory ? (
          <div className="flex flex-1 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : historyError && messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
            <h1 className="text-xl font-bold tracking-tight text-foreground">
              This conversation did not load
            </h1>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">{historyError}</p>
            <button
              type="button"
              onClick={retryHistory}
              className="mt-5 rounded-xl btn-glossy px-5 py-2.5 text-sm font-bold text-white"
            >
              Try again
            </button>
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
            <ChatDoodle className="mb-4 h-16 w-16" />
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Chat with your notes
            </h1>
            <p className="mt-2 max-w-sm text-sm text-muted-foreground">
              Ask questions about anything you have written. Synapse will
              find the relevant notes and answer using them.
            </p>

            {suggestions.length > 0 && (
              <div className="mt-8 flex w-full max-w-md flex-col gap-2">
                {suggestions.map((s) => (
                  <button
                    key={s}
                    onClick={() => handleSubmit(s)}
                    className="sticky-card rounded-2xl border border-black/5 bg-sticky-yellow px-4 py-3 text-left text-sm font-medium text-foreground"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 space-y-5 overflow-y-auto py-6">
            {messages.map((msg, i) => (
              <ChatMessage key={msg.id ?? i} message={msg} onRetry={retryMessage} />
            ))}
            {isThinking && <TypingIndicator />}
            <div ref={scrollRef} />
          </div>
        )}

        <div className="border-t border-border pt-4 pb-4">
          <div className="flex items-end gap-2 rounded-3xl border border-border bg-white p-2 shadow-sm focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/20">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = "auto";
                e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit(input);
                }
              }}
              placeholder="Ask something about your notes..."
              rows={1}
              className="max-h-[120px] flex-1 resize-none bg-transparent px-2 py-1.5 text-sm text-foreground outline-none placeholder:text-muted-foreground"
            />
            <button
              onClick={() => handleSubmit(input)}
              disabled={!input.trim() || isThinking}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full btn-glossy text-primary-foreground disabled:opacity-40"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Synapse can make mistakes. Verify important information.
          </p>
        </div>
      </div>
    </div>
  );
}