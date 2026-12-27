"use client";

import { useRef, useState, useCallback } from "react";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";

export interface Flashcard {
  id: string;
  note_id: string;
  question: string;
  answer: string;
  created_at: string;
}

async function authHeaders(): Promise<Record<string, string> | null> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  return session ? { Authorization: `Bearer ${session.access_token}` } : null;
}

export function useFlashcards() {
  const [flashcards, setFlashcards] = useState<Flashcard[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const lastNoteId = useRef<string | null>(null);
  const requestSeq = useRef(0);

  const fetchFlashcards = useCallback(
    async (
      noteId: string
    ): Promise<{ cards: Flashcard[]; error: string | null }> => {
      const seq = ++requestSeq.current;
      lastNoteId.current = noteId;
      const headers = await authHeaders();
      if (!headers) {
        const message = "You appear to be signed out. Please sign in again.";
        if (seq === requestSeq.current) {
          setError(message);
          setLoading(false);
        }
        return { cards: [], error: message };
      }
      if (seq === requestSeq.current) {
        setLoading(true);
        setError(null);
      }
      try {
        const res = await fetch(`/api/ai/flashcards?noteId=${noteId}`, {
          headers,
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          const message =
            data.error || "Could not load flashcards. Please try again.";
          if (seq === requestSeq.current) setError(message);
          return { cards: [], error: message };
        }
        const cards = (await res.json()) as Flashcard[];
        const safeCards = Array.isArray(cards) ? cards : [];
        if (seq === requestSeq.current) setFlashcards(safeCards);
        return { cards: safeCards, error: null };
      } catch {
        const message =
          "Could not load flashcards. Check your connection and try again.";
        if (seq === requestSeq.current) setError(message);
        return { cards: [], error: message };
      } finally {
        if (seq === requestSeq.current) setLoading(false);
      }
    },
    []
  );

  const retry = useCallback(async () => {
    if (!lastNoteId.current) return { cards: [] as Flashcard[], error: null };
    return fetchFlashcards(lastNoteId.current);
  }, [fetchFlashcards]);

  /**
   * Generate a fresh set for the note. The server replaces any existing
   * cards for that note, so the result here is the whole new set.
   */
  const generateFlashcards = useCallback(async (noteId: string) => {
    const seq = ++requestSeq.current;
    lastNoteId.current = noteId;
    setGenerating(true);
    setError(null);
    try {
      const headers = await authHeaders();
      if (!headers)
        return { error: "You appear to be signed out. Please sign in again." };

      const res = await fetch("/api/ai/flashcards", {
        method: "POST",
        headers: { "Content-Type": "application/json", ...headers },
        body: JSON.stringify({ noteId }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        const message =
          data.error || "Failed to generate flashcards. Please try again.";
        setError(message);
        return { error: message };
      }

      const newCards = (await res.json()) as Flashcard[];
      // Ignore the result if the user has moved to another note since.
      if (seq === requestSeq.current) {
        setFlashcards(Array.isArray(newCards) ? newCards : []);
      }
      return { error: null };
    } catch {
      const message =
        "Failed to generate flashcards. Check your connection and try again.";
      setError(message);
      return { error: message };
    } finally {
      setGenerating(false);
    }
  }, []);

  /** Optimistic delete of one card, rolled back with a toast on failure. */
  const deleteFlashcard = useCallback(
    async (cardId: string): Promise<{ error: string | null }> => {
      let removed: Flashcard | undefined;
      let removedIndex = -1;
      setFlashcards((prev) => {
        removedIndex = prev.findIndex((c) => c.id === cardId);
        removed = prev[removedIndex];
        return prev.filter((c) => c.id !== cardId);
      });
      setDeletingId(cardId);
      try {
        const headers = await authHeaders();
        if (!headers) throw new Error("signed out");
        const res = await fetch(
          `/api/ai/flashcards?id=${encodeURIComponent(cardId)}`,
          { method: "DELETE", headers }
        );
        if (!res.ok) throw new Error("delete failed");
        return { error: null };
      } catch {
        // Only roll back into the list the card came from, not into a
        // different note the user has since opened.
        if (removed && lastNoteId.current === removed.note_id) {
          const card = removed;
          setFlashcards((prev) => {
            if (prev.some((c) => c.id === cardId)) return prev;
            const next = [...prev];
            next.splice(
              Math.min(Math.max(removedIndex, 0), next.length),
              0,
              card
            );
            return next;
          });
        }
        toast.error("Could not delete that card. It has been put back.");
        return { error: "Could not delete that card." };
      } finally {
        setDeletingId(null);
      }
    },
    []
  );

  return {
    flashcards,
    loading,
    generating,
    deletingId,
    error,
    fetchFlashcards,
    generateFlashcards,
    deleteFlashcard,
    retry,
    setFlashcards,
  };
}
