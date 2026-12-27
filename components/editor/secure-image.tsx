"use client";

import { useEffect, useState } from "react";
import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { ImageOff, Loader2, RotateCcw } from "lucide-react";
import { supabase } from "@/lib/supabase";

interface LoadedImage {
  path: string;
  attempt: number;
  url: string | null;
  failed: boolean;
}

export function SecureImageView({ node }: ReactNodeViewProps) {
  const path = typeof node.attrs.path === "string" ? node.attrs.path : "";
  const alt = (node.attrs.alt as string) || "";
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<LoadedImage | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function loadSignedUrl() {
      if (!path) {
        if (!cancelled) setLoaded({ path, attempt, url: null, failed: true });
        return;
      }
      try {
        const { data, error } = await supabase.storage
          .from("note-images")
          .createSignedUrl(path, 3600);

        if (cancelled) return;
        if (error || !data) {
          setLoaded({ path, attempt, url: null, failed: true });
          return;
        }
        setLoaded({ path, attempt, url: data.signedUrl, failed: false });
      } catch {
        if (!cancelled) setLoaded({ path, attempt, url: null, failed: true });
      }
    }

    void loadSignedUrl();
    return () => {
      cancelled = true;
    };
  }, [path, attempt]);

  // Ignore results for a previous path or attempt.
  const current =
    loaded && loaded.path === path && loaded.attempt === attempt
      ? loaded
      : null;

  return (
    <NodeViewWrapper className="my-3">
      {current?.failed ? (
        <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-2xl border border-black/5 bg-sticky-coral px-4 text-center text-sm font-medium text-foreground">
          <span className="flex items-center gap-2">
            <ImageOff className="h-4 w-4" />
            Could not load this image.
          </span>
          <button
            type="button"
            onClick={() => setAttempt((a) => a + 1)}
            className="flex items-center gap-1.5 rounded-xl bg-white/70 px-3 py-1.5 text-xs font-bold text-foreground hover:bg-white"
          >
            <RotateCcw className="h-3 w-3" />
            Try again
          </button>
        </div>
      ) : current?.url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={current.url}
          alt={alt}
          onError={() => {
            // A signed URL can expire while a note stays open. Refresh it
            // a couple of times before giving up.
            if (attempt < 2) setAttempt((a) => a + 1);
            else setLoaded({ path, attempt, url: null, failed: true });
          }}
          className="max-h-[500px] rounded-2xl border border-black/5 object-contain shadow-sm"
        />
      ) : (
        <div className="flex h-40 items-center justify-center rounded-2xl border border-black/5 bg-muted">
          <Loader2 className="h-5 w-5 animate-spin text-primary" />
        </div>
      )}
    </NodeViewWrapper>
  );
}
