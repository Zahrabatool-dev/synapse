"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

export interface Note {
  id: string;
  title: string;
  content: unknown;
  created_at: string;
  updated_at: string;
}

async function authHeaders(): Promise<Record<string, string> | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session ? { Authorization: `Bearer ${session.access_token}` } : null;
}

async function loadNotes(): Promise<Note[]> {
  const headers = await authHeaders();
  if (!headers) {
    throw new Error("You appear to be signed out. Please sign in again.");
  }
  let res: Response;
  try {
    res = await fetch("/api/notes", { headers });
  } catch {
    throw new Error(
      "Could not load your notes. Check your connection and try again."
    );
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Could not load your notes. Please try again.");
  }
  const data = await res.json();
  return Array.isArray(data) ? data : [];
}

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestSeq = useRef(0);

  const fetchNotes = useCallback(async () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError(null);
    try {
      const data = await loadNotes();
      if (seq !== requestSeq.current) return;
      setNotes(data);
    } catch (err) {
      if (seq !== requestSeq.current) return;
      setError(
        err instanceof Error
          ? err.message
          : "Could not load your notes. Please try again."
      );
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const seq = ++requestSeq.current;
    loadNotes()
      .then((data) => {
        if (cancelled || seq !== requestSeq.current) return;
        setNotes(data);
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled || seq !== requestSeq.current) return;
        setError(
          err instanceof Error
            ? err.message
            : "Could not load your notes. Please try again."
        );
      })
      .finally(() => {
        if (!cancelled && seq === requestSeq.current) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  /** Optimistic delete with rollback and a toast on failure. */
  const deleteNote = useCallback(
    async (id: string): Promise<{ error: string | null }> => {
      let removed: Note | undefined;
      let removedIndex = -1;
      setNotes((prev) => {
        removedIndex = prev.findIndex((n) => n.id === id);
        removed = prev[removedIndex];
        return prev.filter((n) => n.id !== id);
      });
      const rollback = () => {
        if (!removed) return;
        const note = removed;
        setNotes((prev) => {
          if (prev.some((n) => n.id === id)) return prev;
          const next = [...prev];
          next.splice(Math.min(Math.max(removedIndex, 0), next.length), 0, note);
          return next;
        });
      };
      try {
        const headers = await authHeaders();
        if (!headers) throw new Error("signed out");
        const res = await fetch(`/api/notes/${id}`, {
          method: "DELETE",
          headers,
        });
        if (!res.ok) throw new Error("delete failed");
        return { error: null };
      } catch {
        rollback();
        toast.error("Could not delete that note. It has been put back.");
        return { error: "Could not delete that note." };
      }
    },
    []
  );

  /** Optimistic create with rollback and a toast on failure. */
  const createNote = useCallback(
    async (input: {
      title: string;
      content?: unknown;
    }): Promise<{ note: Note | null; error: string | null }> => {
      const tempId = `temp-${crypto.randomUUID()}`;
      const now = new Date().toISOString();
      const optimistic: Note = {
        id: tempId,
        title: input.title,
        content: input.content ?? null,
        created_at: now,
        updated_at: now,
      };
      setNotes((prev) => [optimistic, ...prev]);
      try {
        const headers = await authHeaders();
        if (!headers) throw new Error("signed out");
        const res = await fetch("/api/notes", {
          method: "POST",
          headers: { "Content-Type": "application/json", ...headers },
          body: JSON.stringify(input),
        });
        if (!res.ok) throw new Error("create failed");
        const note = (await res.json()) as Note;
        setNotes((prev) => prev.map((n) => (n.id === tempId ? note : n)));
        return { note, error: null };
      } catch {
        setNotes((prev) => prev.filter((n) => n.id !== tempId));
        toast.error("Could not create that note. Please try again.");
        return { note: null, error: "Could not create that note." };
      }
    },
    []
  );

  return {
    notes,
    loading,
    error,
    refetch: fetchNotes,
    retry: fetchNotes,
    setNotes,
    deleteNote,
    createNote,
  };
}
