import { NextRequest, NextResponse } from "next/server";
import {
  getAuthedClient,
  unauthorized,
  serverError,
} from "@/lib/api-helpers";

// GET: list the caller's conversations
export async function GET(request: NextRequest) {
  const authed = await getAuthedClient(request);
  if (!authed) return unauthorized();
  const { supabase, user } = authed;

  const { data, error } = await supabase
    .from("chat_conversations")
    .select("id, user_id, title, created_at, updated_at")
    .eq("user_id", user.id)
    .order("updated_at", { ascending: false })
    .limit(100);

  if (error) return serverError("conversations list", error);
  return NextResponse.json(data);
}

// POST: create a new conversation
export async function POST(request: NextRequest) {
  const authed = await getAuthedClient(request);
  if (!authed) return unauthorized();
  const { supabase, user } = authed;

  const { data, error } = await supabase
    .from("chat_conversations")
    .insert({ user_id: user.id, title: "New chat" })
    .select()
    .single();

  if (error) return serverError("conversation create", error);
  return NextResponse.json(data, { status: 201 });
}
