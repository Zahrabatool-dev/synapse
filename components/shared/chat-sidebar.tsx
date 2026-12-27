"use client";

import { useState, useRef } from "react";
import { Plus, MessageSquare, MoreVertical, Pencil, Trash2 } from "lucide-react";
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
import type { Conversation } from "@/lib/hooks/use-conversations";
import { ChatDoodle } from "@/components/shared/doodles";

interface ChatSidebarProps {
  conversations: Conversation[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onRename: (id: string, title: string) => void;
  onDelete: (id: string) => void;
  error?: string | null;
  onRetry?: () => void;
}

export function ChatSidebar({
  conversations,
  activeId,
  onSelect,
  onNew,
  onRename,
  onDelete,
  error,
  onRetry,
}: ChatSidebarProps) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [titleValue, setTitleValue] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  function startRename(conv: Conversation) {
    setRenamingId(conv.id);
    setTitleValue(conv.title);
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  function submitRename() {
    if (renamingId && titleValue.trim()) {
      onRename(renamingId, titleValue.trim());
    }
    setRenamingId(null);
  }

  return (
    <div className="flex h-full w-64 shrink-0 flex-col border-r border-border bg-background">
      <div className="p-3">
        <button
          onClick={onNew}
          className="flex w-full items-center justify-center gap-2 rounded-xl btn-glossy px-3 py-2.5 text-sm font-bold text-white"
        >
          <Plus className="h-4 w-4" />
          New chat
        </button>
      </div>

      {error && (
        <div className="mx-3 mb-2 rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2.5 text-xs text-destructive">
          <p>{error}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-2 rounded-full border border-destructive/40 bg-background px-2.5 py-1 font-semibold transition hover:bg-destructive/10"
            >
              Try again
            </button>
          )}
        </div>
      )}

      <div className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
        {conversations.map((conv) => (
          <div
            key={conv.id}
            className={`group flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors ${
              activeId === conv.id
                ? "bg-sticky-purple font-semibold text-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5 shrink-0" />
            {renamingId === conv.id ? (
              <input
                ref={inputRef}
                value={titleValue}
                onChange={(e) => setTitleValue(e.target.value)}
                onBlur={submitRename}
                onKeyDown={(e) => {
                  if (e.key === "Enter") inputRef.current?.blur();
                  if (e.key === "Escape") setRenamingId(null);
                }}
                className="min-w-0 flex-1 rounded-lg border border-primary/50 bg-background px-1.5 py-0.5 text-sm text-foreground outline-none" aria-label="Conversation title"
              />
            ) : (
              <button
                onClick={() => onSelect(conv.id)}
                className="min-w-0 flex-1 truncate text-left"
              >
                {conv.title}
              </button>
            )}

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button aria-label="Conversation options" className="shrink-0 rounded-md p-0.5 opacity-0 transition-opacity hover:bg-white/70 focus-visible:opacity-100 group-hover:opacity-100">
                  <MoreVertical className="h-3.5 w-3.5" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" onCloseAutoFocus={(e) => e.preventDefault()}>
                <DropdownMenuItem onSelect={() => startRename(conv)}>
                  <Pencil className="mr-2 h-3.5 w-3.5" />
                  Rename
                </DropdownMenuItem>
                <DropdownMenuItem
                  onSelect={() => setDeleteId(conv.id)}
                  className="text-destructive"
                >
                  <Trash2 className="mr-2 h-3.5 w-3.5" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ))}

        {conversations.length === 0 && !error && (
          <div className="flex flex-col items-center px-2.5 py-8 text-center">
            <ChatDoodle className="mb-3 h-16 w-16 text-primary" />
            <p className="text-sm font-semibold text-foreground">No conversations yet</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Start a new chat, and ask anything about your notes.
            </p>
          </div>
        )}
      </div>

      <AlertDialog open={!!deleteId} onOpenChange={(open) => !open && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="font-semibold text-foreground">Delete this chat?</AlertDialogTitle>
            <AlertDialogDescription>
              This can&apos;t be undone. All messages in this conversation will be permanently deleted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="font-bold">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteId) onDelete(deleteId);
                setDeleteId(null);
              }}
              className="bg-destructive font-bold text-white hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}