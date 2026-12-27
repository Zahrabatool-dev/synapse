"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";

export interface ChatMessage {
  role: "user" | "model";
  text: string;
  sources?: { id: string; title: string }[];
}

export function useChat(conversationId: string | null) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  // Conversation we just sent the first message to. Its history load must
  // not run, or it would wipe the message that was just sent.
  const sentToRef = useRef<string | null>(null);

  useEffect(() => {
    if (!conversationId) {
      setMessages([]);
      setIsLoadingHistory(false);
      return;
    }
    if (sentToRef.current === conversationId) {
      setIsLoadingHistory(false);
      return;
    }
    sentToRef.current = null;

    async function loadHistory() {
      setIsLoadingHistory(true);
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) {
        setIsLoadingHistory(false);
        return;
      }

      const res = await fetch(`/api/ai/conversations/${conversationId}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setMessages(
          data.map((row: { role: "user" | "model"; content: string; sources?: ChatMessage["sources"] }) => ({
            role: row.role,
            text: row.content,
            sources: row.sources ?? undefined,
          }))
        );
      }
      setIsLoadingHistory(false);
    }
    loadHistory();
  }, [conversationId]);

  const sendMessage = useCallback(
    async (text: string, targetConversationId?: string) => {
      const conversationIdToUse = targetConversationId ?? conversationId;
      if (!conversationIdToUse) return;
      sentToRef.current = conversationIdToUse;

      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) return;

      const userMessage: ChatMessage = { role: "user", text };
      setMessages((prev) => [...prev, userMessage]);
      setIsThinking(true);

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            message: text,
            history: messages.map((m) => ({ role: m.role, text: m.text })),
            conversationId: conversationIdToUse,
          }),
        });

        if (!res.ok) throw new Error("Chat request failed");
        const data = await res.json();

        setMessages((prev) => [
          ...prev,
          { role: "model", text: data.reply, sources: data.sources },
        ]);
      } catch {
        setMessages((prev) => [
          ...prev,
          { role: "model", text: "Sorry, something went wrong. Please try again." },
        ]);
      } finally {
        setIsThinking(false);
      }
    },
    [messages, conversationId]
  );

  return { messages, isThinking, isLoadingHistory, sendMessage };
}