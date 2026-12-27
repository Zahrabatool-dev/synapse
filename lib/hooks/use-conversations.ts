"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { supabase } from "@/lib/supabase";

export interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

async function authHeaders(): Promise<Record<string, string> | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return null;
  return { Authorization: `Bearer ${session.access_token}` };
}

export function useConversations() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Only the most recent list request may update state.
  const requestSeqRef = useRef(0);

  const fetchConversations = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    try {
      const headers = await authHeaders();
      if (!headers) throw new Error("You are not signed in.");
      const res = await fetch("/api/ai/conversations", { headers });
      if (!res.ok) throw new Error("Could not load conversations.");
      const data = await res.json();
      if (requestSeqRef.current !== seq) return;
      setConversations(data);
      setError(null);
    } catch {
      if (requestSeqRef.current !== seq) return;
      setError(
        "We could not load your conversations. Check your connection and try again."
      );
    } finally {
      if (requestSeqRef.current === seq) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const seq = ++requestSeqRef.current;
    (async () => {
      const headers = await authHeaders();
      if (!headers) throw new Error("You are not signed in.");
      const res = await fetch("/api/ai/conversations", { headers });
      if (!res.ok) throw new Error("Could not load conversations.");
      return res.json() as Promise<Conversation[]>;
    })()
      .then((data) => {
        if (cancelled || requestSeqRef.current !== seq) return;
        setConversations(data);
        setError(null);
      })
      .catch(() => {
        if (cancelled || requestSeqRef.current !== seq) return;
        setError(
          "We could not load your conversations. Check your connection and try again."
        );
      })
      .finally(() => {
        if (!cancelled && requestSeqRef.current === seq) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function createConversation(): Promise<Conversation | null> {
    try {
      const headers = await authHeaders();
      if (!headers) throw new Error("You are not signed in.");
      const res = await fetch("/api/ai/conversations", {
        method: "POST",
        headers,
      });
      if (!res.ok) throw new Error("Could not start a new chat.");
      const newConv = await res.json();
      setConversations((prev) => [newConv, ...prev]);
      setError(null);
      return newConv;
    } catch {
      setError("We could not start a new chat. Please try again.");
      return null;
    }
  }

  async function renameConversation(id: string, title: string): Promise<boolean> {
    const previous = conversations;
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title } : c))
    );
    try {
      const headers = await authHeaders();
      if (!headers) throw new Error("You are not signed in.");
      const res = await fetch(`/api/ai/conversations/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify({ title }),
      });
      if (!res.ok) throw new Error("Rename failed.");
      return true;
    } catch {
      setConversations(previous); // Roll back the optimistic rename.
      setError("We could not rename that chat. Please try again.");
      return false;
    }
  }

  async function deleteConversation(id: string): Promise<boolean> {
    const previous = conversations;
    setConversations((prev) => prev.filter((c) => c.id !== id));
    try {
      const headers = await authHeaders();
      if (!headers) throw new Error("You are not signed in.");
      const res = await fetch(`/api/ai/conversations/${id}`, {
        method: "DELETE",
        headers,
      });
      if (!res.ok) throw new Error("Delete failed.");
      return true;
    } catch {
      setConversations(previous); // Roll back the optimistic delete.
      setError("We could not delete that chat. Please try again.");
      return false;
    }
  }

  return {
    conversations,
    loading,
    error,
    clearError: () => setError(null),
    refetch: fetchConversations,
    createConversation,
    renameConversation,
    deleteConversation,
  };
}
