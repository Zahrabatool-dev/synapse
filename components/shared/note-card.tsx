"use client";

import { useState, useRef } from "react";
import Link from "next/link";
import { MoreVertical, Pencil, Trash2, Loader2 } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import type { Note } from "@/lib/hooks/use-notes";

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function extractPlainText(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const n = node as { text?: string; content?: unknown[] };
  let text = n.text ? n.text : "";
  if (Array.isArray(n.content)) {
    for (const child of n.content) {
      text += extractPlainText(child) + " ";
    }
  }
  return text;
}

function getPreviewText(content: unknown): string {
  const text = extractPlainText(content).replace(/\s+/g, " ").trim();
  return text.slice(0, 100) || "No content yet";
}
const STICKY_STYLES = [
  "bg-sticky-purple",
  "bg-sticky-yellow",
  "bg-sticky-teal",
  "bg-sticky-coral",
  "bg-sticky-blue",
  "bg-sticky-pink",
];

function stickyStyleFor(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return {
    color: STICKY_STYLES[hash % STICKY_STYLES.length],
    rotate: hash % 2 === 0 ? "-rotate-[0.4deg]" : "rotate-[0.4deg]",
  };
}

interface NoteCardProps {
  note: Note;
  onDeleted: (id: string) => void;
  onRenamed: (id: string, newTitle: string) => void;
}

export function NoteCard({ note, onDeleted, onRenamed }: NoteCardProps) {
  const [isRenaming, setIsRenaming] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [titleValue, setTitleValue] = useState(note.title);
  const inputRef = useRef<HTMLInputElement>(null);

  async function getAuthHeader() {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    return session ? { Authorization: `Bearer ${session.access_token}` } : null;
  }

  async function handleRenameSubmit() {
    setIsRenaming(false);
    const trimmed = titleValue.trim();

    if (!trimmed || trimmed === note.title) {
      setTitleValue(note.title);
      return;
    }

    const authHeader = await getAuthHeader();
    if (!authHeader) return;

    let res: Response;
    try {
      res = await fetch(`/api/notes/${note.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json", ...authHeader },
      body: JSON.stringify({ title: trimmed }),
      });
    } catch {
      setTitleValue(note.title);
      toast.error("Couldn't rename note. Check your connection and try again.");
      return;
    }

    if (res.ok) {
      onRenamed(note.id, trimmed);
      toast.success("Note renamed");
    } else {
      setTitleValue(note.title);
      toast.error("Couldn't rename note");
    }
  }

  async function handleDelete() {
    setIsDeleting(true);
    const authHeader = await getAuthHeader();
    if (!authHeader) {
      setIsDeleting(false);
      return;
    }

    let res: Response;
    try {
      res = await fetch(`/api/notes/${note.id}`, {
        method: "DELETE",
        headers: authHeader,
      });
    } catch {
      setIsDeleting(false);
      toast.error("Couldn't delete note. Check your connection and try again.");
      return;
    }

    if (res.ok) {
      onDeleted(note.id);
      toast.success("Note deleted");
    } else {
      setIsDeleting(false);
      toast.error("Couldn't delete note");
    }
  }

  const sticky = stickyStyleFor(note.id);

  return (
    <div
      className={`sticky-card group relative flex flex-col rounded-2xl border border-black/5 p-5 ${sticky.color} ${sticky.rotate}`}
    >
      <span
        aria-hidden="true"
        className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-primary/70 shadow-sm ring-2 ring-white/70"
      />
      <div className="flex items-start justify-between gap-2">
        {isRenaming ? (
          <input
            ref={inputRef}
            value={titleValue}
            onChange={(e) => setTitleValue(e.target.value)}
            onBlur={handleRenameSubmit}
            onKeyDown={(e) => {
              if (e.key === "Enter") inputRef.current?.blur();
              if (e.key === "Escape") {
                setTitleValue(note.title);
                setIsRenaming(false);
              }
            }}
            autoFocus
            onClick={(e) => e.preventDefault()}
            className="w-full rounded-lg border border-primary/40 bg-white px-2 py-1 text-sm font-semibold text-foreground outline-none"
          />
        ) : (
          <Link href={`/notes/${note.id}`} className="min-w-0 flex-1">
            <h3 className="line-clamp-1 font-bold text-foreground">
              {titleValue}
            </h3>
          </Link>
        )}

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              onClick={(e) => e.preventDefault()}
              aria-label={`Options for ${note.title}`}
              className="shrink-0 rounded-md p-1 text-foreground/60 transition-opacity hover:bg-white/70 hover:text-foreground focus-visible:opacity-100 lg:opacity-0 lg:group-hover:opacity-100"
            >
              {isDeleting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <MoreVertical className="h-4 w-4" />
              )}
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
  align="end"
  onCloseAutoFocus={(e) => e.preventDefault()}
>
            <DropdownMenuItem
              onSelect={() => {
                setTimeout(() => {
                  setIsRenaming(true);
                  setTimeout(() => inputRef.current?.focus(), 50);
                }, 0);
              }}
            >
              <Pencil className="mr-2 h-4 w-4" />
              Rename
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => setShowDeleteDialog(true)}
              className="text-destructive"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Link href={`/notes/${note.id}`}>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-foreground/75">
          {getPreviewText(note.content)}
        </p>
        <p className="mt-4 text-xs font-semibold text-foreground/55">
          {formatDate(note.updated_at)}
        </p>
      </Link>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete &quot;{note.title}&quot;?</AlertDialogTitle>
            <AlertDialogDescription>
              This can&apos;t be undone. The note will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}