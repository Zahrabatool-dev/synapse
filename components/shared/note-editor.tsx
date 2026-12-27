"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import { AlertCircle, Check, Loader2, RotateCcw } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { useNotes, type Note } from "@/lib/hooks/use-notes";
import { BubbleToolbar } from "@/components/editor/bubble-toolbar";
import { SlashCommand } from "@/components/editor/slash-command";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { ReactNodeViewRenderer } from "@tiptap/react";
import { CodeBlockView } from "@/components/editor/code-block";
import { createLowlight, common } from "lowlight";
import { VoiceButton } from "@/components/editor/voice-button";
import { ImageUploadButton } from "@/components/editor/image-upload-button";
import { SecureImage } from "@/components/editor/secure-image-extension";
import { NoteLinkMark, NoteLinkSuggestion } from "@/components/editor/note-link-extension";

const lowlight = createLowlight(common);

/**
 * The editor is created once, but the "[[" link picker needs the current
 * note list when the user types. This tiny external store bridges that:
 * React updates it in an effect, the suggestion plugin reads it on demand.
 */
function createLinkSource() {
  let current: Note[] = [];
  return {
    set(next: Note[]) {
      current = next;
    },
    list(excludeId: string) {
      return current
        .filter((n) => n.id !== excludeId)
        .map((n) => ({ id: n.id, title: n.title }));
    },
  };
}
type SaveStatus = "idle" | "unsaved" | "saving" | "saved" | "error";
type SavePayload = { title?: string; content?: unknown };

const DEBOUNCE_MS = 800;
// Browsers cap keepalive request bodies at about 64 KB. Larger payloads
// fall back to a normal fetch, which the browser may cancel on unload.
const KEEPALIVE_MAX_BYTES = 60_000;

export function NoteEditor({ note }: { note: Note }) {
  const router = useRouter();
  const { notes } = useNotes();
  const [title, setTitle] = useState(note.title);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [saveError, setSaveError] = useState<string | null>(null);
  const [titleError, setTitleError] = useState<string | null>(null);

  const [linkSource] = useState(createLinkSource);
  useEffect(() => {
    linkSource.set(notes);
  }, [linkSource, notes]);

  // Autosave bookkeeping. Title and body edits merge into one pending
  // payload, so neither can cancel the other. Saves are serialized (one
  // in flight at a time) and tagged with the edit sequence they cover, so
  // a slow earlier response can never mark newer edits as saved or
  // overwrite them. The server response is never applied back into the
  // editor, so local edits always win on screen.
  const pendingRef = useRef<SavePayload>({});
  const editSeqRef = useRef(0);
  const inFlightRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const keepaliveWantedRef = useRef(false);
  const tokenRef = useRef<string | null>(null);
  const flushRef = useRef<(options?: { keepalive?: boolean }) => Promise<void>>(
    async () => {}
  );

  const getLinkableNotes = useCallback(
    () => linkSource.list(note.id),
    [linkSource, note.id]
  );

  const flushSave = useCallback(
    async (options?: { keepalive?: boolean }): Promise<void> => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      if (options?.keepalive) keepaliveWantedRef.current = true;
      // One save at a time. If a save is already running, its completion
      // handler flushes again when newer edits are pending.
      if (inFlightRef.current) return;
      const payload = pendingRef.current;
      if (payload.title === undefined && payload.content === undefined) {
        return;
      }
      pendingRef.current = {};
      const seqAtStart = editSeqRef.current;
      inFlightRef.current = true;
      if (mountedRef.current) {
        setSaveStatus("saving");
        setSaveError(null);
      }

      let succeeded = false;
      const fail = (message: string) => {
        // Put the failed payload back under any newer edits, so nothing
        // is lost and newer values still win on the retry.
        pendingRef.current = { ...payload, ...pendingRef.current };
        if (mountedRef.current) {
          setSaveStatus("error");
          setSaveError(message);
        }
      };

      try {
        let token = tokenRef.current;
        if (!options?.keepalive) {
          const {
            data: { session },
          } = await supabase.auth.getSession();
          token = session?.access_token ?? null;
          tokenRef.current = token;
        }
        if (!token) {
          fail("You appear to be signed out, so this could not be saved. Your edits are still here.");
          return;
        }

        const body = JSON.stringify(payload);
        const useKeepalive =
          Boolean(options?.keepalive) &&
          new Blob([body]).size <= KEEPALIVE_MAX_BYTES;
        const res = await fetch(`/api/notes/${note.id}`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body,
          keepalive: useKeepalive,
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          fail(
            data.error ||
              "Could not save your changes. Your edits are still here, please retry."
          );
          return;
        }

        succeeded = true;
        if (mountedRef.current) {
          const hasNewerEdits =
            editSeqRef.current !== seqAtStart ||
            pendingRef.current.title !== undefined ||
            pendingRef.current.content !== undefined;
          setSaveStatus(hasNewerEdits ? "unsaved" : "saved");
          setSaveError(null);
        }
      } catch {
        fail(
          "Could not save your changes. Check your connection, your edits are still here, then retry."
        );
      } finally {
        inFlightRef.current = false;
        // Edits that arrived while this save was in flight get their own
        // save right away instead of waiting for another keystroke. On
        // failure the restored payload waits for the Retry button or the
        // next edit, so a persistent error never loops.
        if (
          succeeded &&
          (pendingRef.current.title !== undefined ||
            pendingRef.current.content !== undefined)
        ) {
          void flushRef.current(
            mountedRef.current && !keepaliveWantedRef.current
              ? undefined
              : { keepalive: true }
          );
        }
      }
    },
    [note.id]
  );

  useEffect(() => {
    flushRef.current = flushSave;
  }, [flushSave]);

  const queueSave = useCallback(
    (partial: SavePayload) => {
      const next: SavePayload = { ...pendingRef.current };
      if (partial.title !== undefined) {
        if (partial.title.trim().length === 0) {
          // The API requires a non-empty title. Keep the body saving,
          // tell the user, and do not queue a title that will fail.
          delete next.title;
          setTitleError("A title cannot be empty, so the title was not saved.");
        } else {
          next.title = partial.title;
          setTitleError(null);
        }
      }
      if (partial.content !== undefined) next.content = partial.content;
      pendingRef.current = next;
      editSeqRef.current += 1;
      if (next.title !== undefined || next.content !== undefined) {
        setSaveStatus((prev) => (prev === "saving" ? prev : "unsaved"));
      }
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        void flushRef.current();
      }, DEBOUNCE_MS);
    },
    []
  );

  // Cache the access token so a flush during page hide or unmount, where
  // awaiting getSession may never finish, can still send with keepalive.
  useEffect(() => {
    let cancelled = false;
    void supabase.auth.getSession().then(({ data: { session } }) => {
      if (!cancelled) tokenRef.current = session?.access_token ?? null;
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      tokenRef.current = session?.access_token ?? null;
    });
    return () => {
      cancelled = true;
      subscription.unsubscribe();
    };
  }, []);

  // Flush pending edits when the tab is hidden, the page is unloading,
  // or this editor unmounts (in-app navigation to another note or page).
  useEffect(() => {
    mountedRef.current = true;
    function onVisibilityChange() {
      if (document.visibilityState === "hidden") {
        void flushRef.current({ keepalive: true });
      }
    }
    function onPageHide() {
      void flushRef.current({ keepalive: true });
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pagehide", onPageHide);
      if (timerRef.current) clearTimeout(timerRef.current);
      mountedRef.current = false;
      void flushRef.current({ keepalive: true });
    };
  }, []);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        codeBlock: false,
      }),
      Placeholder.configure({ placeholder: "Start writing, or type '/' for commands, '[[' to link notes..." }),
      TaskList,
      TaskItem.configure({ nested: true }),
      SlashCommand,
      CodeBlockLowlight.extend({
        addNodeView() {
          return ReactNodeViewRenderer(CodeBlockView);
        },
      }).configure({ lowlight }),
      SecureImage,
      NoteLinkMark,
      // Link rows are synced server-side from the saved content, so no
      // separate create call is needed here. Removing a link from the
      // text removes the row on the next save.
      NoteLinkSuggestion.configure({
        getNotes: getLinkableNotes,
        onLinkCreated: () => {},
      }),
    ],
    content: (note.content as object) ?? "",
    editorProps: {
      attributes: {
        class: "tiptap min-h-[60vh] text-base leading-relaxed text-foreground",
      },
      handleClick: (view, pos, event) => {
        const target = event.target as HTMLElement;
        const linkEl = target.closest("[data-note-id]");
        if (linkEl) {
          const noteId = linkEl.getAttribute("data-note-id");
          if (noteId) {
            void flushRef.current({ keepalive: true });
            router.push(`/notes/${noteId}`);
            return true;
          }
        }
        return false;
      },
    },
    immediatelyRender: false,
  });

  useEffect(() => {
    if (!editor) return;
    function handleUpdate() {
      queueSave({ content: editor!.getJSON() });
    }
    editor.on("update", handleUpdate);
    return () => {
      editor.off("update", handleUpdate);
    };
  }, [editor, queueSave]);

  return (
    <div className="mx-auto max-w-3xl rounded-2xl border border-black/5 bg-background p-5 shadow-sm sm:p-8">
      <div className="mb-6 flex items-center justify-between">
        <Link
          href="/dashboard"
          onClick={() => void flushSave({ keepalive: true })}
          className="text-sm font-bold text-primary hover:underline"
        >
          Back to notes
        </Link>
        <div
          className="flex items-center gap-1.5 text-xs font-semibold text-foreground"
          role="status"
          aria-live="polite"
        >
          {saveStatus === "unsaved" && (
            <span className="flex items-center gap-1.5 rounded-full bg-sticky-yellow px-2.5 py-1">
              Unsaved changes
            </span>
          )}
          {saveStatus === "saving" && (
            <span className="flex items-center gap-1.5 rounded-full bg-sticky-yellow px-2.5 py-1">
              <Loader2 className="h-3 w-3 animate-spin" />
              Saving...
            </span>
          )}
          {saveStatus === "saved" && (
            <span className="flex items-center gap-1.5 rounded-full bg-sticky-teal px-2.5 py-1">
              <Check className="h-3 w-3" />
              Saved
            </span>
          )}
          {saveStatus === "error" && (
            <span className="flex items-center gap-2 rounded-full bg-sticky-coral px-2.5 py-1">
              <AlertCircle className="h-3 w-3" />
              Not saved
              <button
                type="button"
                onClick={() => void flushSave()}
                className="flex items-center gap-1 rounded-full bg-white/70 px-2 py-0.5 font-bold hover:bg-white"
              >
                <RotateCcw className="h-3 w-3" />
                Retry
              </button>
            </span>
          )}
        </div>
      </div>

      {saveStatus === "error" && saveError && (
        <p className="mb-4 rounded-xl bg-sticky-coral px-4 py-3 text-sm font-medium text-foreground">
          {saveError}
        </p>
      )}

      <input
        value={title}
        maxLength={200}
        onChange={(e) => {
          setTitle(e.target.value);
          queueSave({ title: e.target.value });
        }}
        placeholder="Untitled"
        className="w-full bg-transparent font-display text-4xl tracking-tight text-foreground outline-none placeholder:text-muted-foreground" aria-label="Note title"
      />
      {titleError && (
        <p className="mt-1 text-xs font-semibold text-destructive">{titleError}</p>
      )}

      <div className="mt-4 flex w-fit items-center gap-1 rounded-full border border-black/5 bg-muted px-2 py-1">
        <VoiceButton editor={editor} />
        <ImageUploadButton editor={editor} />
      </div>

      <div className="mt-6">
        <BubbleToolbar editor={editor} />
        <EditorContent editor={editor} />
      </div>
    </div>
  );
}
