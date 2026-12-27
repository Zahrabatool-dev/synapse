import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getGeminiModel } from "@/lib/gemini";
import { extractPlainText } from "@/lib/note-text";
import { checkRateLimit } from "@/lib/rate-limit";
import {
  getAuthedClient,
  unauthorized,
  badRequest,
  notFound,
  serverError,
  parseJsonBody,
} from "@/lib/api-helpers";

const generateSchema = z.object({
  noteId: z.string().uuid(),
});

/** AI output is untrusted input: validate its shape before storing it. */
const flashcardsSchema = z
  .array(
    z.object({
      question: z.string().trim().min(1).max(500),
      answer: z.string().trim().min(1).max(1000),
    })
  )
  .min(1)
  .max(12);

// GET: existing flashcards for one of the caller's notes
export async function GET(request: NextRequest) {
  const authed = await getAuthedClient(request);
  if (!authed) return unauthorized();
  const { supabase, user } = authed;

  const noteId = request.nextUrl.searchParams.get("noteId");
  if (!noteId || !z.string().uuid().safeParse(noteId).success) {
    return badRequest("A valid noteId is required");
  }

  // The note must belong to the caller before its cards are returned.
  const { data: note, error: noteError } = await supabase
    .from("notes")
    .select("id")
    .eq("id", noteId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (noteError) return serverError("flashcards note lookup", noteError);
  if (!note) return notFound("Note not found");

  const { data, error } = await supabase
    .from("flashcards")
    .select("id, note_id, question, answer, created_at")
    .eq("note_id", noteId)
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) return serverError("flashcards list", error);
  return NextResponse.json(data);
}

// POST: generate flashcards for one of the caller's notes
export async function POST(request: NextRequest) {
  const authed = await getAuthedClient(request);
  if (!authed) return unauthorized();
  const { supabase, user } = authed;

  const body = await parseJsonBody(request);
  const parsed = generateSchema.safeParse(body);
  if (!parsed.success) return badRequest("A valid noteId is required");
  const { noteId } = parsed.data;

  // Per-user AI budget guard: 10 flashcard generations per hour.
  const limit = checkRateLimit(`flashcards:${user.id}`, 10, 60 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: "Flashcard generation limit reached for now. Please try again later." },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } }
    );
  }

  const { data: note, error: noteError } = await supabase
    .from("notes")
    .select("id, title, content")
    .eq("id", noteId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (noteError) return serverError("flashcards note load", noteError);
  if (!note) return notFound("Note not found");

  const plainText = extractPlainText(note.content)
    .replace(/\s+/g, " ")
    .trim();

  if (plainText.length < 20) {
    return badRequest("This note needs more content before generating flashcards");
  }

  const prompt = `Based on the following note titled "${note.title}", generate 5-8 flashcards (question and answer pairs) that test understanding of the key concepts.

Respond ONLY with valid JSON in this exact format, no markdown formatting, no code fences:
[{"question": "...", "answer": "..."}]

Note content:
${plainText.slice(0, 4000)}`;

  try {
    const model = getGeminiModel(undefined, 2048);

    let result;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        result = await model.generateContent(prompt);
        break;
      } catch (err) {
        const isOverloaded = err instanceof Error && err.message.includes("503");
        if (!isOverloaded || attempt === 1) throw err;
        await new Promise((resolve) => setTimeout(resolve, 1500));
      }
    }

    if (!result) throw new Error("No result from Gemini");

    let raw = result.response.text().trim();
    raw = raw.replace(/^```json\s*/i, "").replace(/```$/, "").trim();

    let parsedJson: unknown;
    try {
      parsedJson = JSON.parse(raw);
    } catch {
      return NextResponse.json(
        { error: "The AI returned flashcards in an unexpected format. Please try again." },
        { status: 502 }
      );
    }

    const cards = flashcardsSchema.safeParse(parsedJson);
    if (!cards.success) {
      return NextResponse.json(
        { error: "The AI returned flashcards in an unexpected format. Please try again." },
        { status: 502 }
      );
    }

    const rowsToInsert = cards.data.map((card) => ({
      note_id: noteId,
      question: card.question,
      answer: card.answer,
    }));

    const { data: inserted, error: insertError } = await supabase
      .from("flashcards")
      .insert(rowsToInsert)
      .select();

    if (insertError) return serverError("flashcards insert", insertError);
    return NextResponse.json(inserted, { status: 201 });
  } catch (err) {
    console.error("[api] flashcard generation:", err);
    return NextResponse.json(
      { error: "Failed to generate flashcards. Please try again." },
      { status: 502 }
    );
  }
}
