import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getAuthedClient,
  unauthorized,
  badRequest,
  serverError,
  parseJsonBody,
} from "@/lib/api-helpers";

/** Cap note bodies so one note cannot grow without bound. */
export const MAX_NOTE_CONTENT_CHARS = 500_000;

const MAX_LINKS_PER_NOTE = 200;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type AuthedClient = NonNullable<Awaited<ReturnType<typeof getAuthedClient>>>;

interface ExtractedLink {
  targetNoteId: string;
  /** The visible link text from the note body, kept for clarity. */
  text: string;
}

/**
 * Walk TipTap JSON and collect noteLink marks. The note_links table has
 * no link_text column in the assumed schema (see the Phase 0 migration),
 * so the visible text lives in the note content itself and is updated by
 * saving the content. The rows only record source and target.
 */
export function extractNoteLinks(
  content: unknown,
  sourceNoteId: string
): ExtractedLink[] {
  const byTarget = new Map<string, ExtractedLink>();

  function walk(node: unknown) {
    if (!node || typeof node !== "object") return;
    const current = node as {
      text?: unknown;
      marks?: unknown;
      content?: unknown;
    };
    if (Array.isArray(current.marks)) {
      for (const mark of current.marks) {
        if (!mark || typeof mark !== "object") continue;
        const m = mark as { type?: unknown; attrs?: { noteId?: unknown } };
        if (m.type !== "noteLink") continue;
        const targetNoteId = m.attrs?.noteId;
        if (typeof targetNoteId !== "string") continue;
        if (!UUID_PATTERN.test(targetNoteId)) continue;
        if (targetNoteId === sourceNoteId) continue;
        const text =
          typeof current.text === "string" ? current.text.slice(0, 200) : "";
        const existing = byTarget.get(targetNoteId);
        if (!existing && byTarget.size >= MAX_LINKS_PER_NOTE) continue;
        if (!existing || text.length > existing.text.length) {
          byTarget.set(targetNoteId, { targetNoteId, text });
        }
      }
    }
    if (Array.isArray(current.content)) {
      for (const child of current.content) {
        if (byTarget.size >= MAX_LINKS_PER_NOTE) break;
        walk(child);
      }
    }
  }

  walk(content);
  return [...byTarget.values()];
}

/**
 * Make the outgoing note_links rows for one note match its saved content:
 * delete rows whose target is no longer linked in the text, insert rows
 * for new targets, and keep rows that are still linked. Targets that do
 * not belong to the caller (deleted notes, or ids that were never theirs)
 * are dropped rather than failing the whole save. Returns an error value
 * for the caller to turn into a 500, or null on success. Safe to retry:
 * running it again with the same content changes nothing.
 */
export async function syncNoteLinks(
  authed: AuthedClient,
  sourceNoteId: string,
  content: unknown
): Promise<unknown> {
  const { supabase, user } = authed;
  const desired = extractNoteLinks(content, sourceNoteId);

  let desiredIds = new Set<string>();
  if (desired.length > 0) {
    const { data: owned, error: ownedError } = await supabase
      .from("notes")
      .select("id")
      .eq("user_id", user.id)
      .in(
        "id",
        desired.map((link) => link.targetNoteId)
      );
    if (ownedError) return ownedError;
    desiredIds = new Set((owned ?? []).map((note) => note.id as string));
  }

  const { data: existing, error: existingError } = await supabase
    .from("note_links")
    .select("id, target_note_id")
    .eq("source_note_id", sourceNoteId)
    .limit(1000);
  if (existingError) return existingError;

  const existingRows = existing ?? [];
  const existingTargetIds = new Set(
    existingRows.map((row) => row.target_note_id as string)
  );

  const staleIds = existingRows
    .filter((row) => !desiredIds.has(row.target_note_id as string))
    .map((row) => row.id as string);
  if (staleIds.length > 0) {
    const { error: deleteError } = await supabase
      .from("note_links")
      .delete()
      .eq("source_note_id", sourceNoteId)
      .in("id", staleIds);
    if (deleteError) return deleteError;
  }

  const newRows = [...desiredIds]
    .filter((targetNoteId) => !existingTargetIds.has(targetNoteId))
    .map((targetNoteId) => ({
      source_note_id: sourceNoteId,
      target_note_id: targetNoteId,
    }));
  if (newRows.length > 0) {
    const { error: insertError } = await supabase
      .from("note_links")
      .insert(newRows);
    if (insertError) return insertError;
  }

  return null;
}

const createNoteSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  content: z
    .unknown()
    .nullable()
    .optional()
    .refine(
      (value) =>
        value === undefined ||
        value === null ||
        (typeof value === "object" &&
          JSON.stringify(value).length <= MAX_NOTE_CONTENT_CHARS),
      { message: "Note content is too large" }
    ),
});

export async function GET(request: NextRequest) {
  const authed = await getAuthedClient(request);
  if (!authed) return unauthorized();
  const { supabase, user } = authed;

  // List views (dashboard, search, study, chat suggestions, link picker)
  // currently use note content for previews and search, so content stays
  // in the response for now. A hard cap keeps the payload bounded.
  const rawLimit = Number(request.nextUrl.searchParams.get("limit") ?? 200);
  const rawOffset = Number(request.nextUrl.searchParams.get("offset") ?? 0);
  const limit = Number.isFinite(rawLimit)
    ? Math.min(Math.max(Math.floor(rawLimit), 1), 200)
    : 200;
  const offset = Number.isFinite(rawOffset)
    ? Math.max(Math.floor(rawOffset), 0)
    : 0;

  const { data, error } = await supabase
    .from("notes")
    .select("id, user_id, title, content, created_at, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) return serverError("notes list", error);
  return NextResponse.json(data);
}

export async function POST(request: NextRequest) {
  const authed = await getAuthedClient(request);
  if (!authed) return unauthorized();
  const { supabase, user } = authed;

  const body = await parseJsonBody(request);
  const parsed = createNoteSchema.safeParse(body);
  if (!parsed.success) return badRequest("Invalid note data");

  const { data, error } = await supabase
    .from("notes")
    .insert({
      user_id: user.id,
      title: parsed.data.title || "Untitled",
      content: parsed.data.content ?? null,
    })
    .select()
    .single();

  if (error) return serverError("note create", error);

  // Sync any links already present in the starting content (for example a
  // template). A failure here is logged, not returned, because the note
  // now exists and a client retry would create a duplicate. The next
  // content save re-syncs the links.
  if (parsed.data.content) {
    const linkError = await syncNoteLinks(authed, data.id, parsed.data.content);
    if (linkError) {
      console.error("[api] note create link sync:", linkError);
    }
  }

  return NextResponse.json(data, { status: 201 });
}
