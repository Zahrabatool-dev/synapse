"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Sparkles,
  Mic,
  Loader2,
  Check,
  KeyRound,
  Download,
  Trash2,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { PencilDoodle } from "@/components/shared/doodles";
import { PasswordInput } from "@/components/shared/password-input";
import { ProfileAvatar } from "@/components/shared/profile-avatar";
import {
  AVATAR_CHOICES,
  DEFAULT_AVATAR_ID,
  getStoredAvatar,
  setStoredAvatar,
  type AvatarId,
} from "@/lib/avatar";
import { friendlyAuthError } from "@/lib/auth-errors";
import { passwordSchema, PASSWORD_POLICY_TEXT } from "@/lib/validations";
import { extractPlainText } from "@/lib/note-text";
import type { Note } from "@/lib/hooks/use-notes";

const SUPPORT_EMAIL = "zahrabatoolmns@gmail.com";

const TONE_OPTIONS = [
  { value: "concise", label: "Concise", description: "Short, to-the-point answers" },
  { value: "balanced", label: "Balanced", description: "Clear and moderately detailed" },
  { value: "detailed", label: "Detailed", description: "Thorough, in-depth answers" },
];

const VOICE_LANGUAGES = [
  { value: "en-US", label: "English (US)" },
  { value: "en-GB", label: "English (UK)" },
  { value: "ur-PK", label: "Urdu" },
  { value: "hi-IN", label: "Hindi" },
  { value: "ar-SA", label: "Arabic" },
  { value: "es-ES", label: "Spanish" },
  { value: "fr-FR", label: "French" },
];

/* ------------------------------------------------------------------ */
/* Note export helpers                                                 */
/* ------------------------------------------------------------------ */

interface DocNode {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type?: string; attrs?: Record<string, unknown> }[];
  content?: DocNode[];
}

function inlineMarkdown(node: DocNode): string {
  if (node.type === "hardBreak") return "\n";
  if (node.type === "text") {
    let text = node.text ?? "";
    for (const mark of node.marks ?? []) {
      if (mark.type === "bold") text = `**${text}**`;
      else if (mark.type === "italic") text = `*${text}*`;
      else if (mark.type === "code") text = `\`${text}\``;
      else if (mark.type === "strike") text = `~~${text}~~`;
      else if (mark.type === "link" && typeof mark.attrs?.href === "string") {
        text = `[${text}](${mark.attrs.href})`;
      }
    }
    return text;
  }
  return (node.content ?? []).map(inlineMarkdown).join("");
}

function blockMarkdown(node: DocNode, depth = 0): string {
  const children = node.content ?? [];
  switch (node.type) {
    case "doc":
      return children.map((child) => blockMarkdown(child)).filter(Boolean).join("\n\n");
    case "heading": {
      const level = Math.min(Math.max(Number(node.attrs?.level) || 2, 1), 6);
      return `${"#".repeat(level)} ${children.map(inlineMarkdown).join("")}`;
    }
    case "paragraph":
      return children.map(inlineMarkdown).join("");
    case "bulletList":
    case "taskList":
      return children.map((child) => blockMarkdown(child, depth)).join("\n");
    case "orderedList":
      return children
        .map((child, index) => {
          const body = blockMarkdown(child, depth).replace(/^- /, "");
          return `${"  ".repeat(depth)}${index + 1}. ${body.trimStart()}`;
        })
        .join("\n");
    case "listItem":
    case "taskItem": {
      const checkbox =
        node.type === "taskItem"
          ? node.attrs?.checked
            ? "[x] "
            : "[ ] "
          : "";
      const parts = children.map((child) =>
        child.type === "paragraph"
          ? (child.content ?? []).map(inlineMarkdown).join("")
          : blockMarkdown(child, depth + 1)
      );
      return `${"  ".repeat(depth)}- ${checkbox}${parts.join("\n")}`;
    }
    case "blockquote":
      return children
        .map((child) => blockMarkdown(child))
        .join("\n\n")
        .split("\n")
        .map((line) => `> ${line}`)
        .join("\n");
    case "codeBlock":
      return `\`\`\`\n${extractPlainText(node)}\n\`\`\``;
    case "horizontalRule":
      return "---";
    case "secureImage":
    case "image": {
      const alt = typeof node.attrs?.alt === "string" ? node.attrs.alt : "image";
      return `[Image: ${alt}]`;
    }
    default:
      return children.map((child) => blockMarkdown(child, depth)).filter(Boolean).join("\n\n");
  }
}

function noteToMarkdown(note: Note): string {
  const body =
    note.content && typeof note.content === "object"
      ? blockMarkdown(note.content as DocNode)
      : extractPlainText(note.content);
  return `# ${note.title}\n\nCreated: ${note.created_at}\nUpdated: ${note.updated_at}\n\n${body}`.trim();
}

function downloadFile(filename: string, contents: string, type: string) {
  const url = URL.createObjectURL(new Blob([contents], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function todayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

/* ------------------------------------------------------------------ */

export default function SettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [tone, setTone] = useState("balanced");
  const [voiceLang, setVoiceLang] = useState("en-US");
  const [avatarId, setAvatarId] = useState<AvatarId>(DEFAULT_AVATAR_ID);
  const [savingAvatarId, setSavingAvatarId] = useState<AvatarId | null>(null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [exporting, setExporting] = useState<"json" | "markdown" | null>(null);

  const [deleteConfirm, setDeleteConfirm] = useState("");
  const [deletingData, setDeletingData] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchUser = useCallback(async () => {
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) throw new Error("Could not load settings.");
    return user;
  }, []);

  const applyUser = useCallback(
    (user: Awaited<ReturnType<typeof fetchUser>> | null) => {
      if (!user) {
        setLoadError(
          "We could not load your settings. Check your connection and try again."
        );
        setLoading(false);
        return;
      }
      setEmail(user.email ?? "");
      setName(user.user_metadata?.full_name ?? "");
      setTone(user.user_metadata?.ai_tone ?? "balanced");
      setVoiceLang(user.user_metadata?.voice_lang ?? "en-US");
      const stored = getStoredAvatar(user);
      setAvatarId(stored);
      setStoredAvatar(stored);
      setLoadError(null);
      setLoading(false);
    },
    []
  );

  useEffect(() => {
    let cancelled = false;
    fetchUser()
      .then((user) => {
        if (!cancelled) applyUser(user);
      })
      .catch(() => {
        if (!cancelled) applyUser(null);
      });
    return () => {
      cancelled = true;
    };
  }, [fetchUser, applyUser]);

  function retryLoadUser() {
    setLoading(true);
    setLoadError(null);
    fetchUser()
      .then(applyUser)
      .catch(() => applyUser(null));
  }

  async function handleSave() {
    setSaving(true);
    const { error } = await supabase.auth.updateUser({
      data: {
        full_name: name,
        ai_tone: tone,
        voice_lang: voiceLang,
      },
    });
    setSaving(false);

    if (error) {
      toast.error("Couldn't save settings");
      return;
    }
    toast.success("Settings saved");
  }

  async function handleChooseAvatar(next: AvatarId) {
    if (next === avatarId || savingAvatarId) return;
    const previous = avatarId;
    setAvatarId(next);
    setStoredAvatar(next);
    setSavingAvatarId(next);
    const { error } = await supabase.auth.updateUser({
      data: { avatar_id: next },
    });
    setSavingAvatarId(null);
    if (error) {
      setAvatarId(previous);
      setStoredAvatar(previous);
      toast.error("We could not save your avatar. Please try again.");
      return;
    }
    toast.success("Avatar saved");
  }

  async function handleChangePassword() {
    setPasswordError(null);
    if (!currentPassword) {
      setPasswordError("Enter your current password first.");
      return;
    }
    const parsed = passwordSchema.safeParse(newPassword);
    if (!parsed.success) {
      setPasswordError(parsed.error.issues[0]?.message ?? PASSWORD_POLICY_TEXT);
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError("The new passwords do not match.");
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError("Your new password must be different from your current password.");
      return;
    }

    setChangingPassword(true);
    // Re-authenticate first, so a borrowed unlocked session cannot
    // silently take over the account by changing the password.
    const { error: reauthError } = await supabase.auth.signInWithPassword({
      email,
      password: currentPassword,
    });
    if (reauthError) {
      setChangingPassword(false);
      setPasswordError(
        "Your current password is incorrect. Please check it and try again."
      );
      return;
    }
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    setChangingPassword(false);
    if (error) {
      setPasswordError(friendlyAuthError(error));
      return;
    }
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    toast.success("Password changed");
  }

  async function fetchAllNotes(): Promise<Note[]> {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) throw new Error("You are not signed in.");
    const all: Note[] = [];
    const pageSize = 200;
    for (let offset = 0; ; offset += pageSize) {
      const res = await fetch(`/api/notes?limit=${pageSize}&offset=${offset}`, {
        headers: { Authorization: `Bearer ${session.access_token}` },
      });
      if (!res.ok) throw new Error("Could not load your notes.");
      const page = (await res.json()) as Note[];
      all.push(...page);
      if (page.length < pageSize) break;
    }
    return all;
  }

  async function handleExport(format: "json" | "markdown") {
    setExporting(format);
    try {
      const notes = await fetchAllNotes();
      if (format === "json") {
        downloadFile(
          `synapse-notes-${todayStamp()}.json`,
          JSON.stringify(
            { exported_at: new Date().toISOString(), notes },
            null,
            2
          ),
          "application/json"
        );
      } else {
        const markdown =
          notes.length === 0
            ? "# My Synapse notes\n\nNo notes yet.\n"
            : notes.map(noteToMarkdown).join("\n\n---\n\n") + "\n";
        downloadFile(
          `synapse-notes-${todayStamp()}.md`,
          markdown,
          "text/markdown"
        );
      }
      toast.success(
        notes.length === 0
          ? "Export downloaded. It is empty because you have no notes yet."
          : `Exported ${notes.length} ${notes.length === 1 ? "note" : "notes"}`
      );
    } catch {
      toast.error("We could not export your notes. Please try again.");
    } finally {
      setExporting(null);
    }
  }

  /**
   * Delete-my-data. There is no service role key in the browser, so the
   * auth account itself cannot be removed from here, and we do not fake
   * it. Everything the signed-in user owns is deleted under row level
   * security, in an order that respects the links between tables, then
   * the user is signed out. Every step is safe to retry: if one fails,
   * nothing is hidden and pressing the button again continues the job.
   */
  async function handleDeleteMyData() {
    if (deleteConfirm !== "DELETE" || deletingData) return;
    setDeletingData(true);
    setDeleteError(null);

    const fail = (step: string) => {
      setDeletingData(false);
      setDeleteError(
        `Something went wrong while deleting ${step}. Some data may already be gone. You are still signed in, and you can press the button again to continue, or email ${SUPPORT_EMAIL} for help.`
      );
    };

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      fail("your data, because we could not confirm who is signed in");
      return;
    }

    // 1. Uploaded images, stored under a folder named with the user id.
    for (;;) {
      const { data: files, error: listError } = await supabase.storage
        .from("note-images")
        .list(user.id, { limit: 100 });
      if (listError) return fail("your uploaded images");
      const paths = (files ?? [])
        .filter((file) => file.id)
        .map((file) => `${user.id}/${file.name}`);
      if (paths.length === 0) break;
      const { error: removeError } = await supabase.storage
        .from("note-images")
        .remove(paths);
      if (removeError) return fail("your uploaded images");
    }

    // 2. Chat messages, then the conversations that held them.
    const { error: messagesError } = await supabase
      .from("chat_messages")
      .delete()
      .eq("user_id", user.id);
    if (messagesError) return fail("your chat messages");

    const { error: conversationsError } = await supabase
      .from("chat_conversations")
      .delete()
      .eq("user_id", user.id);
    if (conversationsError) return fail("your conversations");

    // 3. Flashcards and note links belong to notes, so they go first.
    const { data: ownNotes, error: notesListError } = await supabase
      .from("notes")
      .select("id")
      .eq("user_id", user.id);
    if (notesListError) return fail("your notes");
    const noteIds = (ownNotes ?? []).map((note) => note.id as string);

    for (let i = 0; i < noteIds.length; i += 100) {
      const chunk = noteIds.slice(i, i + 100);
      const { error: flashcardsError } = await supabase
        .from("flashcards")
        .delete()
        .in("note_id", chunk);
      if (flashcardsError) return fail("your flashcards");

      const { error: linksError } = await supabase
        .from("note_links")
        .delete()
        .in("source_note_id", chunk);
      if (linksError) return fail("your note links");
    }

    // 4. The notes themselves.
    const { error: notesError } = await supabase
      .from("notes")
      .delete()
      .eq("user_id", user.id);
    if (notesError) return fail("your notes");

    setStoredAvatar(DEFAULT_AVATAR_ID);
    await supabase.auth.signOut();
    setDeletingData(false);
    toast.success("Your data has been deleted and you have been signed out.");
    router.push("/");
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="mx-auto flex max-w-2xl flex-col items-center rounded-2xl border border-destructive/30 bg-destructive/5 px-6 py-14 text-center shadow-sm">
        <h1 className="text-lg font-semibold text-foreground">Settings did not load</h1>
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{loadError}</p>
        <button
          type="button"
          onClick={retryLoadUser}
          className="mt-5 rounded-xl btn-glossy px-5 py-2.5 text-sm font-bold text-white"
        >
          Try again
        </button>
      </div>
    );
  }

  const inputClass =
    "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary/60";
  const sectionClass =
    "mt-4 rounded-2xl border border-black/5 bg-background p-6 shadow-sm";

  return (
    <div className="mx-auto max-w-2xl">
      <div className="flex items-center gap-3">
        <PencilDoodle className="h-11 w-11 shrink-0 text-primary" />
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Settings
          </h1>
          <p className="mt-0.5 text-sm text-muted-foreground">
            Manage your profile and preferences.
          </p>
        </div>
      </div>

      {/* Profile Section */}
      <section className="mt-8 rounded-2xl border border-black/5 bg-background p-6 shadow-sm">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sticky-purple"><User className="h-4 w-4 text-foreground" /></span>
          Profile
        </div>

        <div className="mt-5 space-y-4">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground" htmlFor="settings-name">Name</label>
            <input
              id="settings-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className={inputClass}
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground" htmlFor="settings-email">Email</label>
            <input
              id="settings-email"
              value={email}
              disabled
              className="w-full cursor-not-allowed rounded-xl border border-border bg-muted px-3 py-2 text-sm text-muted-foreground outline-none"
            />
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-foreground">Avatar</p>
            <p className="text-xs text-muted-foreground">
              Pick a doodle. It saves straight away and shows wherever your
              profile appears.
            </p>
            <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label="Choose your avatar">
              {AVATAR_CHOICES.map((choice) => {
                const selected = avatarId === choice.id;
                return (
                  <button
                    key={choice.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={`${choice.label} avatar`}
                    disabled={savingAvatarId !== null}
                    onClick={() => handleChooseAvatar(choice.id)}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3 shadow-sm transition disabled:opacity-60 ${
                      selected
                        ? "border-primary bg-sticky-purple"
                        : "border-black/5 bg-background hover:-translate-y-0.5 hover:shadow"
                    }`}
                  >
                    <ProfileAvatar avatarId={choice.id} size={44} />
                    <span className="flex items-center gap-1 text-xs font-semibold text-foreground">
                      {choice.label}
                      {savingAvatarId === choice.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : selected ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : null}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* AI Preferences */}
      <section className={sectionClass}>
        <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sticky-yellow"><Sparkles className="h-4 w-4 text-foreground" /></span>
          AI response style
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Applies to Chat and AI-generated content.
        </p>

        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {TONE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setTone(opt.value)}
              className={`rounded-2xl border p-3 text-left shadow-sm transition ${
                tone === opt.value
                  ? "border-primary bg-sticky-purple"
                  : "border-black/5 bg-background hover:-translate-y-0.5 hover:shadow"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-foreground">
                  {opt.label}
                </span>
                {tone === opt.value && <Check className="h-4 w-4 text-foreground" />}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{opt.description}</p>
            </button>
          ))}
        </div>
      </section>

      {/* Voice Input */}
      <section className={sectionClass}>
        <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sticky-teal"><Mic className="h-4 w-4 text-foreground" /></span>
          Voice input language
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Used when recording voice notes in the editor.
        </p>

        <select
          value={voiceLang}
          onChange={(e) => setVoiceLang(e.target.value)}
          className="mt-4 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary/60" aria-label="Voice input language"
        >
          {VOICE_LANGUAGES.map((lang) => (
            <option key={lang.value} value={lang.value}>
              {lang.label}
            </option>
          ))}
        </select>
      </section>

      <button
        onClick={handleSave}
        disabled={saving}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl btn-glossy py-2.5 text-sm font-bold text-white disabled:opacity-60 sm:w-auto sm:px-6"
      >
        {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : "Save changes"}
      </button>

      {/* Change password */}
      <section className={sectionClass}>
        <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sticky-yellow"><KeyRound className="h-4 w-4 text-foreground" /></span>
          Change password
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          {PASSWORD_POLICY_TEXT}
        </p>

        <div className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground" htmlFor="current-password">Current password</label>
            <PasswordInput
              id="current-password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              placeholder="Your current password"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground" htmlFor="new-password">New password</label>
            <PasswordInput
              id="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="Your new password"
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground" htmlFor="confirm-password">Confirm new password</label>
            <PasswordInput
              id="confirm-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              placeholder="Repeat your new password"
            />
          </div>
          {passwordError && (
            <p className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive" role="alert">
              {passwordError}
            </p>
          )}
          <button
            type="button"
            onClick={handleChangePassword}
            disabled={changingPassword}
            className="flex w-full items-center justify-center gap-2 rounded-xl btn-glossy py-2.5 text-sm font-bold text-white disabled:opacity-60 sm:w-auto sm:px-6"
          >
            {changingPassword ? <Loader2 className="h-4 w-4 animate-spin" /> : "Change password"}
          </button>
        </div>
      </section>

      {/* Export notes */}
      <section className={sectionClass}>
        <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sticky-teal"><Download className="h-4 w-4 text-foreground" /></span>
          Export your notes
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          Download all of your notes in one file. Markdown is easy to read
          anywhere. JSON keeps the full note data. Images inside notes are
          listed by name in Markdown, since they stay in private storage.
        </p>
        <div className="mt-4 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => handleExport("markdown")}
            disabled={exporting !== null}
            className="flex items-center justify-center gap-2 rounded-xl btn-glossy px-5 py-2.5 text-sm font-bold text-white disabled:opacity-60"
          >
            {exporting === "markdown" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Download Markdown"}
          </button>
          <button
            type="button"
            onClick={() => handleExport("json")}
            disabled={exporting !== null}
            className="flex items-center justify-center gap-2 rounded-xl border border-black/10 bg-background px-5 py-2.5 text-sm font-bold text-foreground shadow-sm transition hover:-translate-y-0.5 hover:shadow disabled:opacity-60"
          >
            {exporting === "json" ? <Loader2 className="h-4 w-4 animate-spin" /> : "Download JSON"}
          </button>
        </div>
      </section>

      {/* Delete my data */}
      <section className="mt-4 rounded-2xl border border-destructive/30 bg-background p-6 shadow-sm">
        <div className="flex items-center gap-2.5 text-sm font-semibold text-foreground">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sticky-pink"><Trash2 className="h-4 w-4 text-foreground" /></span>
          Delete my data
        </div>
        <p className="mt-2 text-sm text-muted-foreground">
          This permanently deletes your notes, note links, flashcards, chat
          conversations and messages, and uploaded images, then signs you
          out. It cannot be undone, so export your notes first if you want
          a copy.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          Your sign-in account itself cannot be removed from this page. To
          have the account fully removed as well, email{" "}
          <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-primary hover:underline">
            {SUPPORT_EMAIL}
          </a>{" "}
          from your account email address.
        </p>

        <div className="mt-4 space-y-3">
          <div className="space-y-1.5">
            <label className="text-sm font-medium text-foreground" htmlFor="delete-confirm">
              Type DELETE to confirm
            </label>
            <input
              id="delete-confirm"
              value={deleteConfirm}
              onChange={(e) => setDeleteConfirm(e.target.value)}
              placeholder="DELETE"
              autoComplete="off"
              className={inputClass}
            />
          </div>
          {deleteError && (
            <p className="rounded-xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive" role="alert">
              {deleteError}
            </p>
          )}
          <button
            type="button"
            onClick={handleDeleteMyData}
            disabled={deleteConfirm !== "DELETE" || deletingData}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-destructive py-2.5 text-sm font-bold text-white transition-opacity hover:opacity-90 disabled:opacity-50 sm:w-auto sm:px-6"
          >
            {deletingData ? <Loader2 className="h-4 w-4 animate-spin" /> : "Delete my data and sign out"}
          </button>
        </div>
      </section>
    </div>
  );
}
