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
  return NextResponse.json(data, { status: 201 });
}
