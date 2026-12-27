"use client";

import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { supabase } from "@/lib/supabase";

export interface ChatMessage {
  /** Stable client-side id, used for optimistic send and retry. */
  id?: string;
  role: "user" | "model";
  text: string;
  sources?: { id: string; title: string }[];
  /** Only set on optimistic user messages that have not been confirmed. */
  status?: "sending" | "failed";
}

interface ChatState {
  /** Conversation these messages belong to. */
  conversationId: string | null;
  messages: ChatMessage[];
  historyError: string | null;
  /** True once history for this conversation has loaded (or was sent into). */
  loaded: boolean;
}

let messageCounter = 0;
function newMessageId(): string {
  messageCounter += 1;
  return `local-${Date.now()}-${messageCounter}`;
}

export function useChat(conversationId: string | null) {
  const [state, setState] = useState<ChatState>({
    conversationId: null,
    messages: [],
    historyError: null,
    loaded: false,
  });
  const [thinkingFor, setThinkingFor] = useState<string | null>(null);
  const [historyNonce, setHistoryNonce] = useState(0);

  // Conversation we just sent the first message to. Its history load must
  // not run, or it would wipe the message that was just sent.
  const sentToRef = useRef<string | null>(null);
  // Latest conversation the user is looking at. Async work compares
  // against this so a slow load or reply for a conversation the user has
  // already left never lands in the one they switched to.
  const activeIdRef = useRef<string | null>(conversationId);
  const messagesRef = useRef<ChatMessage[]>([]);

  // Messages only ever show for the conversation they belong to, so
  // switching conversations can never flash the previous one's history.
  const isCurrent = state.conversationId === conversationId;
  const messages = useMemo(
    () => (isCurrent ? state.messages : []),
    [isCurrent, state.messages]
  );
  const historyError = isCurrent ? state.historyError : null;
  const isLoadingHistory =
    conversationId !== null && (!isCurrent || !state.loaded) && !historyError;

  useEffect(() => {
    activeIdRef.current = conversationId;
    // Once the user leaves the conversation they just sent into, coming
    // back must load its real history from the server again.
    if (conversationId !== sentToRef.current) sentToRef.current = null;
  }, [conversationId]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    if (!conversationId || sentToRef.current === conversationId) return;
    let cancelled = false;
    const targetId = conversationId;

    (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      if (!session) throw new Error("You are not signed in.");
      const res = await fetch(`/api/ai/conversations/${targetId}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) throw new Error("Could not load this conversation.");
      return res.json();
    })()
      .then(
        (
          data: {
            role: "user" | "model";
            content: string;
            sources?: ChatMessage["sources"];
          }[]
        ) => {
          if (cancelled || activeIdRef.current !== targetId) return;
          setState({
            conversationId: targetId,
            loaded: true,
            historyError: null,
            messages: data.map((row) => ({
              role: row.role,
              text: row.content,
              sources: row.sources ?? undefined,
            })),
          });
        }
      )
      .catch(() => {
        if (cancelled || activeIdRef.current !== targetId) return;
        setState({
          conversationId: targetId,
          loaded: true,
          messages: [],
          historyError:
            "We could not load this conversation. Check your connection and try again.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [conversationId, historyNonce]);

  const retryHistory = useCallback(() => {
    // A retry must really reload, even for a conversation we sent into.
    sentToRef.current = null;
    setState((prev) => ({ ...prev, historyError: null, loaded: false }));
    setHistoryNonce((n) => n + 1);
  }, []);

  const updateMessages = useCallback(
    (targetId: string, update: (prev: ChatMessage[]) => ChatMessage[]) => {
      setState((prev) => ({
        conversationId: targetId,
        loaded: true,
        historyError: null,
        messages: update(
          prev.conversationId === targetId ? prev.messages : []
        ),
      }));
    },
    []
  );

  const deliver = useCallback(
    async (text: string, targetId: string, messageId: string) => {
      setThinkingFor(targetId);
      const isStale = () =>
        activeIdRef.current !== null && activeIdRef.current !== targetId;

      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!session) throw new Error("You are not signed in.");

        const history = messagesRef.current
          .filter((m) => m.id !== messageId && m.status !== "failed")
          .map((m) => ({ role: m.role, text: m.text }));

        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            message: text,
            history,
            conversationId: targetId,
          }),
        });
        if (!res.ok) throw new Error("Chat request failed");
        const data = await res.json();

        if (isStale()) return; // Saved server-side; shown on return.
        updateMessages(targetId, (prev) => [
          ...prev.map((m) =>
            m.id === messageId ? { ...m, status: undefined } : m
          ),
          { role: "model", text: data.reply, sources: data.sources },
        ]);
      } catch {
        if (isStale()) return;
        // Keep the user's words on screen with a clear failed state and
        // a retry button, instead of silently dropping or faking a reply.
        updateMessages(targetId, (prev) =>
          prev.map((m) =>
            m.id === messageId ? { ...m, status: "failed" as const } : m
          )
        );
      } finally {
        setThinkingFor((current) => (current === targetId ? null : current));
      }
    },
    [updateMessages]
  );

  const sendMessage = useCallback(
    async (text: string, targetConversationId?: string) => {
      const targetId = targetConversationId ?? conversationId;
      if (!targetId) return false;
      sentToRef.current = targetId;

      const userMessage: ChatMessage = {
        id: newMessageId(),
        role: "user",
        text,
        status: "sending",
      };
      updateMessages(targetId, (prev) => [...prev, userMessage]);
      await deliver(text, targetId, userMessage.id as string);
      return true;
    },
    [conversationId, deliver, updateMessages]
  );

  const retryMessage = useCallback(
    async (message: ChatMessage) => {
      const targetId = conversationId;
      if (!targetId || !message.id) return;
      sentToRef.current = targetId;
      updateMessages(targetId, (prev) =>
        prev.map((m) =>
          m.id === message.id ? { ...m, status: "sending" as const } : m
        )
      );
      await deliver(message.text, targetId, message.id);
    },
    [conversationId, deliver, updateMessages]
  );

  const isThinking =
    thinkingFor !== null &&
    (conversationId === null || thinkingFor === conversationId);

  return {
    messages,
    isThinking,
    isLoadingHistory,
    historyError,
    retryHistory,
    sendMessage,
    retryMessage,
  };
}
