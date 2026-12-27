"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import type { Note } from "@/lib/hooks/use-notes";

interface NoteResult {
  id: string;
  note: Note | null;
  notFound: boolean;
  error: string | null;
}

async function loadNote(
  id: string
): Promise<Omit<NoteResult, "id">> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) {
    return {
      note: null,
      notFound: false,
      error: "You appear to be signed out. Please sign in again.",
    };
  }
  let res: Response;
  try {
    res = await fetch(`/api/notes/${id}`, {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
  } catch {
    return {
      note: null,
      notFound: false,
      error: "Could not load this note. Check your connection and try again.",
    };
  }
  if (res.status === 404) {
    return { note: null, notFound: true, error: null };
  }
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    return {
      note: null,
      notFound: false,
      error: data.error || "Could not load this note. Please try again.",
    };
  }
  const note = await res.json();
  return { note, notFound: false, error: null };
}

export function useNote(id: string) {
  const [result, setResult] = useState<NoteResult | null>(null);
  const [loading, setLoading] = useState(true);
  const requestSeq = useRef(0);

  const fetchNote = useCallback(async () => {
    const seq = ++requestSeq.current;
    setLoading(true);
    try {
      const loaded = await loadNote(id);
      if (seq !== requestSeq.current) return;
      setResult({ id, ...loaded });
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    let cancelled = false;
    const seq = ++requestSeq.current;
    loadNote(id)
      .then((loaded) => {
        if (cancelled || seq !== requestSeq.current) return;
        setResult({ id, ...loaded });
      })
      .finally(() => {
        if (!cancelled && seq === requestSeq.current) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  // A result for a previous note id is never shown for the current id.
  const current = result && result.id === id ? result : null;

  return {
    note: current?.note ?? null,
    loading: loading || !current,
    notFound: current?.notFound ?? false,
    error: current?.error ?? null,
    refetch: fetchNote,
    retry: fetchNote,
  };
}
