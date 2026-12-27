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

// The editor no longer calls this directly: saving note content syncs
// outgoing links server-side in the notes API, which also removes stale
// links. This endpoint stays for compatibility and creates one link.
const createLinkSchema = z.object({
  sourceNoteId: z.string().uuid(),
  targetNoteId: z.string().uuid(),
});

export async function POST(request: NextRequest) {
  const authed = await getAuthedClient(request);
  if (!authed) return unauthorized();
  const { supabase, user } = authed;

  const body = await parseJsonBody(request);
  const parsed = createLinkSchema.safeParse(body);
  if (!parsed.success) return badRequest("Invalid note IDs");
  const { sourceNoteId, targetNoteId } = parsed.data;

  if (sourceNoteId === targetNoteId) {
    return badRequest("A note cannot link to itself");
  }

  // Both ends of the link must belong to the caller. This check lives in
  // code as well as in RLS, so ownership never depends on one layer alone.
  const { data: owned, error: ownedError } = await supabase
    .from("notes")
    .select("id")
    .eq("user_id", user.id)
    .in("id", [sourceNoteId, targetNoteId]);

  if (ownedError) return serverError("note link ownership check", ownedError);
  if (!owned || owned.length !== 2) return notFound("Note not found");

  const { data: existing, error: existingError } = await supabase
    .from("note_links")
    .select("id, source_note_id, target_note_id")
    .eq("source_note_id", sourceNoteId)
    .eq("target_note_id", targetNoteId)
    .maybeSingle();

  if (existingError) return serverError("note link lookup", existingError);
  if (existing) return NextResponse.json(existing);

  const { data, error } = await supabase
    .from("note_links")
    .insert({
      source_note_id: sourceNoteId,
      target_note_id: targetNoteId,
    })
    .select()
    .single();

  if (error) return serverError("note link create", error);
  return NextResponse.json(data, { status: 201 });
}
