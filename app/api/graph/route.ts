import { NextRequest, NextResponse } from "next/server";
import {
  getAuthedClient,
  unauthorized,
  serverError,
} from "@/lib/api-helpers";

export async function GET(request: NextRequest) {
  const authed = await getAuthedClient(request);
  if (!authed) return unauthorized();
  const { supabase, user } = authed;

  const { data: notes, error: notesError } = await supabase
    .from("notes")
    .select("id, title")
    .eq("user_id", user.id)
    .limit(500);

  if (notesError) return serverError("graph notes", notesError);

  const noteIds = notes.map((note) => note.id);
  const ownIds = new Set(noteIds);

  let links: { id: string; source_note_id: string; target_note_id: string }[] = [];
  if (noteIds.length > 0) {
    const { data, error: linksError } = await supabase
      .from("note_links")
      .select("id, source_note_id, target_note_id")
      .in("source_note_id", noteIds)
      .limit(2000);

    if (linksError) return serverError("graph links", linksError);
    // Only edges between the caller's own notes are ever returned.
    links = (data ?? []).filter(
      (link) => ownIds.has(link.source_note_id) && ownIds.has(link.target_note_id)
    );
  }

  const nodes = notes.map((note) => ({
    id: note.id,
    data: { label: note.title },
  }));

  const edges = links.map((link) => ({
    id: link.id,
    source: link.source_note_id,
    target: link.target_note_id,
  }));

  return NextResponse.json({ nodes, edges });
}
