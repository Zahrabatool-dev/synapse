"use client";

import { useRef, useState } from "react";
import { ImageIcon, Loader2 } from "lucide-react";
import type { Editor } from "@tiptap/core";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
// SVG is deliberately excluded because SVG files can carry script. This
// matches the storage bucket rules set up in Phase 0.
const ALLOWED_TYPES: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/gif": "gif",
  "image/webp": "webp",
};

function formatSize(bytes: number) {
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function ImageUploadButton({ editor }: { editor: Editor | null }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    // Clear the input right away so picking the same file again after an
    // error still triggers a change event.
    e.target.value = "";
    if (!file || !editor) return;

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      toast.error(
        file.type === "image/svg+xml"
          ? "SVG images are not supported because they can contain script. Please use a PNG, JPEG, GIF or WebP image."
          : "Please choose a PNG, JPEG, GIF or WebP image."
      );
      return;
    }
    if (file.size === 0) {
      toast.error("That image file is empty. Please choose another image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error(
        `That image is ${formatSize(file.size)}. Images can be up to 5 MB, please choose a smaller one.`
      );
      return;
    }

    setIsUploading(true);
    let uploadedPath: string | null = null;
    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        toast.error("You appear to be signed out, so the image was not uploaded.");
        return;
      }

      const path = `${user.id}/${crypto.randomUUID()}.${ext}`;

      const { error } = await supabase.storage
        .from("note-images")
        .upload(path, file, { contentType: file.type });

      if (error) {
        toast.error("Upload failed. Please try again.");
        return;
      }
      uploadedPath = path;

      const inserted = editor
        .chain()
        .focus()
        .insertContent({
          type: "secureImage",
          attrs: { path, alt: file.name },
        })
        .run();

      if (!inserted) {
        // The file reached storage but never made it into the note, so
        // remove the orphaned object instead of leaving it behind.
        await supabase.storage.from("note-images").remove([path]);
        uploadedPath = null;
        toast.error("The image could not be added to the note, so the upload was removed. Please try again.");
        return;
      }
      // Inserted into the note. Autosave now owns saving it, and its
      // error state keeps the image in the note for a retry, so the
      // stored file must not be deleted on a later save failure.
      uploadedPath = null;
    } catch {
      if (uploadedPath) {
        await supabase.storage
          .from("note-images")
          .remove([uploadedPath])
          .catch(() => undefined);
      }
      toast.error("Upload failed. Check your connection and try again.");
    } finally {
      setIsUploading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={isUploading || !editor}
        className="flex h-8 w-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-sticky-yellow hover:text-foreground disabled:opacity-60"
        title="Insert image (PNG, JPEG, GIF or WebP, up to 5 MB)"
        aria-label="Insert image"
      >
        {isUploading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <ImageIcon className="h-4 w-4" />
        )}
      </button>
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/gif,image/webp"
        onChange={(e) => void handleFileSelect(e)}
        className="hidden"
      />
    </>
  );
}
