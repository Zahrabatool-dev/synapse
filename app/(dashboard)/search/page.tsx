"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Search as SearchIcon, FileText, Loader2 } from "lucide-react";
import { useNotes } from "@/lib/hooks/use-notes";
import { extractPlainText, getPreviewText } from "@/lib/note-text";
import { EmptyNotesDoodle, PencilDoodle } from "@/components/shared/doodles";

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export default function SearchPage() {
  const { notes, loading } = useNotes();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return notes.filter((note) => {
      const haystack =
        note.title.toLowerCase() +
        " " +
        extractPlainText(note.content).toLowerCase();
      return haystack.includes(q);
    });
  }, [notes, query]);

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
        ) : query.trim() === "" ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-background px-6 py-14 text-center shadow-sm">
            <EmptyNotesDoodle className="mb-4 h-20 w-20 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">Find anything, fast</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Start typing above, and matching notes will appear here.
            </p>
          </div>
        ) : results.length === 0 ? (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-border bg-background px-6 py-14 text-center shadow-sm">
            <EmptyNotesDoodle className="mb-4 h-20 w-20 text-primary" />
            <h3 className="text-lg font-semibold text-foreground">Nothing matched that</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              No notes found for &quot;{query}&quot;. Try a shorter word, or check the spelling.
            </p>
          </div>
        ) : (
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
                    {note.title}
                  </h3>
                  <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">
                    {getPreviewText(note.content)}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-muted-foreground">
                  {formatDate(note.updated_at)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}