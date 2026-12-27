import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  getAuthedClient,
  unauthorized,
  badRequest,
  notFound,
  serverError,
  parseJsonBody,
} from "@/lib/api-helpers";
import { MAX_NOTE_CONTENT_CHARS, syncNoteLinks } from "../route";

const updateNoteSchema = z
  .object({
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
  })
  .refine((data) => data.title !== undefined || data.content !== undefined, {
    message: "Nothing to update",
  });

function isValidNoteId(id: string): boolean {
  return z.string().uuid().safeParse(id).success;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authed = await getAuthedClient(request);
  if (!authed) return unauthorized();
  const { supabase, user } = authed;
  const { id } = await params;
  if (!isValidNoteId(id)) return notFound("Note not found");

  const { data, error } = await supabase
    .from("notes")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (error) return serverError("note get", error);
  if (!data) return notFound("Note not found");
  return NextResponse.json(data);
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authed = await getAuthedClient(request);
  if (!authed) return unauthorized();
  const { supabase, user } = authed;
  const { id } = await params;
  if (!isValidNoteId(id)) return notFound("Note not found");

  const body = await parseJsonBody(request);
  const parsed = updateNoteSchema.safeParse(body);
  if (!parsed.success) return badRequest("Invalid note data");

  const updateData: { title?: string; content?: unknown; updated_at: string } = {
    updated_at: new Date().toISOString(),
  };
  if (parsed.data.title !== undefined) updateData.title = parsed.data.title;
  if (parsed.data.content !== undefined) updateData.content = parsed.data.content;

  const { data, error } = await supabase
    .from("notes")
    .update(updateData)
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .maybeSingle();

  if (error) return serverError("note update", error);
  if (!data) return notFound("Note not found");

  // Keep outgoing link rows in step with the saved body: stale links are
  // deleted, new links are created, links still in the text are kept.
  // If this fails the client shows a save error and its retry re-sends
  // the same content, which re-runs this sync safely.
  if (parsed.data.content !== undefined) {
    const linkError = await syncNoteLinks(authed, id, parsed.data.content);
    if (linkError) return serverError("note link sync", linkError);
  }

  return NextResponse.json(data);
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authed = await getAuthedClient(request);
  if (!authed) return unauthorized();
  const { supabase, user } = authed;
  const { id } = await params;
  if (!isValidNoteId(id)) return notFound("Note not found");

  // Verify ownership before touching dependent rows. The Phase 0
  // migration defines RLS policies only, with no foreign key cascade, so
  // links and flashcards are deleted explicitly here instead of relying
  // on the database to clean them up.
  const { data: note, error: noteError } = await supabase
    .from("notes")
    .select("id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (noteError) return serverError("note delete lookup", noteError);
  if (!note) return notFound("Note not found");

  const { error: linksError } = await supabase
    .from("note_links")
    .delete()
    .or(`source_note_id.eq.${id},target_note_id.eq.${id}`);
  if (linksError) return serverError("note links delete", linksError);

  const { error: cardsError } = await supabase
    .from("flashcards")
    .delete()
    .eq("note_id", id);
  if (cardsError) return serverError("note flashcards delete", cardsError);

  const { data, error } = await supabase
    .from("notes")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");

  if (error) return serverError("note delete", error);
  if (!data || data.length === 0) return notFound("Note not found");
  return NextResponse.json({ success: true });
}
