export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sessionExists } from "@/lib/requireSession";
import { checkRateLimit } from "@/lib/rateLimit";
import { publicName } from "@/lib/username";
import { readSession } from "@/lib/session";

const REPLY_WINDOW_MS = 60 * 60 * 1000;
const REPLY_LIMIT = 10;
const BODY_MAX_LENGTH = 4000;

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(req: NextRequest) {
  try {
    const postId = req.nextUrl.searchParams.get("post_id");
    if (!postId) return NextResponse.json({ error: "Missing post_id" }, { status: 400 });

    const sessionId = readSession(req);
    if (!sessionId || !(await sessionExists(supabase, sessionId))) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const { data, error } = await supabase
      .from("community_replies")
      .select("*")
      .eq("post_id", postId)
      .order("created_at", { ascending: true });
    if (error) throw error;

    let blocked = new Set<string>();
    if (sessionId) {
      const { data: blocks } = await supabase
        .from("blocked_members")
        .select("blocked_session_id")
        .eq("session_id", sessionId);
      blocked = new Set((blocks || []).map((b: any) => b.blocked_session_id));
    }

    // Same rule as the feed: session_id is the auth token and must not leave
    // the server. Whitelist, and drop replies from blocked members.
    const replies = (data || [])
      .filter((r: any) => !blocked.has(r.session_id))
      .map((r: any) => ({
        id: r.id,
        post_id: r.post_id,
        author_name: r.author_name,
        body: r.body,
        created_at: r.created_at,
      }));

    return NextResponse.json({ replies });
  } catch (err: any) {
    return (console.error(err), NextResponse.json({ error: "Server error" }, { status: 500 }));
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sessionId = req.cookies.get("trimtrack_session")?.value || body.session_id;
    const text = (body.body || "").trim();
    if (!sessionId || !body.post_id || !text) return NextResponse.json({ error: "Missing params" }, { status: 400 });
    if (!(await sessionExists(supabase, sessionId))) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    if (text.length > BODY_MAX_LENGTH) {
      return NextResponse.json({ error: "Reply is too long" }, { status: 400 });
    }

    const limit = await checkRateLimit("community-reply", sessionId, REPLY_LIMIT, REPLY_WINDOW_MS);
    if (!limit.allowed) {
      return NextResponse.json({ error: "Too many replies. Try again later." }, { status: 429 });
    }

    const author_name = await publicName(supabase, sessionId);

    const { data, error } = await supabase
      .from("community_replies")
      .insert({ post_id: body.post_id, session_id: sessionId, author_name, body: text })
      .select()
      .single();
    if (error) throw error;
    const { session_id: _private, ...reply } = data;
    return NextResponse.json({ ok: true, reply });
  } catch (err: any) {
    return (console.error(err), NextResponse.json({ error: "Server error" }, { status: 500 }));
  }
}