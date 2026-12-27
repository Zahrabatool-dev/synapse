"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import Link from "next/link";
import { Search as SearchIcon, FileText, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";
import type { Note } from "@/lib/hooks/use-notes";
import { extractPlainText, getPreviewText } from "@/lib/note-text";
import { EmptyNotesDoodle, PencilDoodle } from "@/components/shared/doodles";

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Wrap matched search terms in a sticky-yellow highlight. */
function highlight(text: string, terms: string[]): ReactNode {
  if (terms.length === 0 || !text) return text;
  const pattern = new RegExp(`(${terms.map(escapeRegExp).join("|")})`, "gi");
  const parts = text.split(pattern);
  if (parts.length === 1) return text;
  return parts.map((part, index) =>
    terms.some((term) => part.toLowerCase() === term) ? (
      <mark
        key={index}
        className="rounded-sm bg-sticky-yellow px-0.5 text-foreground"
      >
        {part}
      </mark>
    ) : (
      <span key={index}>{part}</span>
    )
  );
}

/** Snippet centred on the first content match, so the highlight shows. */
function makeSnippet(note: Note, terms: string[]): string {
  const plain = extractPlainText(note.content).replace(/\s+/g, " ").trim();
  if (!plain) return "No content yet";
  const lower = plain.toLowerCase();
  let firstMatch = -1;
  for (const term of terms) {
    const at = lower.indexOf(term);
    if (at !== -1 && (firstMatch === -1 || at < firstMatch)) firstMatch = at;
  }
  if (firstMatch === -1) return getPreviewText(note.content);
  const start = Math.max(0, firstMatch - 40);
  const end = Math.min(plain.length, firstMatch + 80);
  return `${start > 0 ? "..." : ""}${plain.slice(start, end)}${end < plain.length ? "..." : ""}`;
}

export default function SearchPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const requestSeqRef = useRef(0);

  // Fetched here rather than through useNotes so a failure is a real,
  // visible error state with retry instead of an empty-looking list.
  const fetchNotes = useCallback(async (): Promise<Note[]> => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) throw new Error("You are not signed in.");
    const res = await fetch("/api/notes?limit=200", {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
    if (!res.ok) throw new Error("Could not load notes.");
    return res.json();
  }, []);

  const applyLoadResult = useCallback(
    (seq: number, data: Note[] | null) => {
      if (requestSeqRef.current !== seq) return;
      if (data) {
        setNotes(data);
        setError(null);
      } else {
        setError(
          "We could not load your notes, so search has nothing to look through yet. Check your connection and try again."
        );
      }
      setLoading(false);
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    const seq = ++requestSeqRef.current;
    fetchNotes()
      .then((data) => {
        if (!cancelled) applyLoadResult(seq, data);
      })
      .catch(() => {
        if (!cancelled) applyLoadResult(seq, null);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchNotes, applyLoadResult]);

  function retryLoad() {
    setLoading(true);
    setError(null);
    const seq = ++requestSeqRef.current;
    fetchNotes()
      .then((data) => applyLoadResult(seq, data))
      .catch(() => applyLoadResult(seq, null));
  }

  const terms = useMemo(
    () =>
      Array.from(
        new Set(query.trim().toLowerCase().split(/\s+/).filter(Boolean))
      ),
    [query]
  );

  const results = useMemo(() => {
    if (terms.length === 0) return [];
    const scored = notes
      .map((note) => {
        const title = note.title.toLowerCase();
        const body = extractPlainText(note.content).toLowerCase();
        const matchesAll = terms.every(
          (term) => title.includes(term) || body.includes(term)
        );
        if (!matchesAll) return null;
        const titleHits = terms.filter((term) => title.includes(term)).length;
        return { note, titleHits };
      })
      .filter((entry): entry is { note: Note; titleHits: number } => entry !== null);

    // Title matches first, then most recently updated.
    scored.sort((a, b) => {
      if (b.titleHits !== a.titleHits) return b.titleHits - a.titleHits;
      return (
        new Date(b.note.updated_at).getTime() -
        new Date(a.note.updated_at).getTime()
      );
    });
    return scored.map((entry) => entry.note);
  }, [notes, terms]);

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-3">
        <PencilDoodle className="h-11 w-11 shrink-0 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Search
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Search across all your notes.
          </p>
        </div>
      </div>

      <div className="mt-6 flex items-center gap-2.5 rounded-2xl border border-black/5 bg-background px-4 py-3 shadow-sm focus-within:border-primary/50">
        <SearchIcon className="h-4 w-4 shrink-0 text-primary" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title or content..." aria-label="Search notes"
          className="flex-1 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground"
        />
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
          </div>
        ) : error ? (
          <div className="flex flex-col items-center rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-14 text-center shadow-sm">
            <h3 className="text-lg font-semibold text-foreground">Search is unavailable</h3>
            <p className="mt-1 max-w-sm text-sm text-muted-foreground">{error}</p>
            <button
              type="button"
              onClick={retryLoad}
              className="mt-5 rounded-xl btn-glossy px-5 py-2.5 text-sm font-bold text-white"
            >
              Try again
            </button>
          </div>
        ) : query.trim() === "" ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-background px-6 py-14 text-center shadow-sm">
            <EmptyNotesDoodle className="mb-4 h-20 w-20 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">Find anything, fast</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {notes.length === 0
                ? "You have no notes yet. Write your first note, then come back here to search it."
                : "Start typing above, and matching notes will appear here."}
            </p>
          </div>
        ) : results.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-background px-6 py-14 text-center shadow-sm">
            <EmptyNotesDoodle className="mb-4 h-20 w-20 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">Nothing matched that</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              {notes.length === 0
                ? "You have no notes yet, so there is nothing to match."
                : <>No notes found for &quot;{query}&quot;. Try a shorter word, or check the spelling.</>}
            </p>
          </div>
        ) : (
          <>
            <p className="mb-3 text-xs text-muted-foreground" aria-live="polite">
              {results.length} {results.length === 1 ? "note" : "notes"} found. Title matches come first.
            </p>
            <div className="space-y-2">
              {results.map((note) => (
                <Link
                  key={note.id}
                  href={`/notes/${note.id}`}
                  className="flex items-start gap-3 rounded-2xl border border-black/5 bg-background p-4 shadow-sm transition hover:-translate-y-0.5 hover:shadow"
                >
                  <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sticky-yellow">
                    <FileText className="h-4 w-4 text-foreground" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="line-clamp-1 text-sm font-semibold text-foreground">
                      {highlight(note.title, terms)}
                    </h3>
                    <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                      {highlight(makeSnippet(note, terms), terms)}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatDate(note.updated_at)}
                  </span>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
