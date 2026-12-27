"use client";

import { useEffect, useState } from "react";
import { NodeViewWrapper, type ReactNodeViewProps } from "@tiptap/react";
import { ImageOff, Loader2 } from "lucide-react";
import { supabase } from "@/lib/supabase";

export function SecureImageView({ node }: ReactNodeViewProps) {
  const path = node.attrs.path as string;
  const alt = (node.attrs.alt as string) || "";
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadSignedUrl() {
      const { data, error } = await supabase.storage
        .from("note-images")
        .createSignedUrl(path, 3600);

      if (cancelled) return;
      if (error || !data) {
        setFailed(true);
        return;
      }
      setUrl(data.signedUrl);
    }

    loadSignedUrl();
    return () => {
      cancelled = true;
    };
  }, [path]);

  return (
    <NodeViewWrapper className="my-3">
      {failed ? (
        <div className="flex h-40 items-center justify-center gap-2 rounded-2xl border border-black/5 bg-sticky-coral text-sm font-medium text-foreground">
          <ImageOff className="h-4 w-4" />
          Couldn&apos;t load this image, please try again.
        </div>
      ) : url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={alt}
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