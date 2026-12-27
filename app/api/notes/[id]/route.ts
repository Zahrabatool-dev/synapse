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
import { MAX_NOTE_CONTENT_CHARS } from "../route";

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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authed = await getAuthedClient(request);
  if (!authed) return unauthorized();
  const { supabase, user } = authed;
  const { id } = await params;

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
