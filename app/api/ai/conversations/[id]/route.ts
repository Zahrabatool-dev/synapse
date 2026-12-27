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

const renameSchema = z.object({
  title: z.string().trim().min(1).max(120),
});

// GET: messages in one of the caller's conversations
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authed = await getAuthedClient(request);
  if (!authed) return unauthorized();
  const { supabase, user } = authed;
  const { id } = await params;

  // Verify the conversation belongs to the caller before reading messages.
  const { data: conversation, error: conversationError } = await supabase
    .from("chat_conversations")
    .select("id")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  if (conversationError) return serverError("conversation lookup", conversationError);
  if (!conversation) return notFound("Conversation not found");

  const { data, error } = await supabase
    .from("chat_messages")
    .select("id, user_id, conversation_id, role, content, sources, created_at")
    .eq("conversation_id", id)
    .eq("user_id", user.id)
    .order("created_at", { ascending: true })
    .limit(500);

  if (error) return serverError("conversation messages", error);
  return NextResponse.json(data);
}

// PATCH: rename a conversation
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authed = await getAuthedClient(request);
  if (!authed) return unauthorized();
  const { supabase, user } = authed;
  const { id } = await params;

  const body = await parseJsonBody(request);
  const parsed = renameSchema.safeParse(body);
  if (!parsed.success) return badRequest("Invalid title");

  const { data, error } = await supabase
    .from("chat_conversations")
    .update({ title: parsed.data.title, updated_at: new Date().toISOString() })
    .eq("id", id)
    .eq("user_id", user.id)
    .select()
    .maybeSingle();

  if (error) return serverError("conversation rename", error);
  if (!data) return notFound("Conversation not found");
  return NextResponse.json(data);
}

// DELETE: delete a conversation (its messages cascade in the database)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const authed = await getAuthedClient(request);
  if (!authed) return unauthorized();
  const { supabase, user } = authed;
  const { id } = await params;

  const { data, error } = await supabase
    .from("chat_conversations")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id");

  if (error) return serverError("conversation delete", error);
  if (!data || data.length === 0) return notFound("Conversation not found");
  return NextResponse.json({ success: true });
}
