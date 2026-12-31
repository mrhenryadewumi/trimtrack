export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { checkRateLimit } from "@/lib/rateLimit";
import { sessionExists } from "@/lib/requireSession";
import { cleanUsername, publicName, usernameIdeas, usernameProblem } from "@/lib/username";
import { readSession } from "@/lib/session";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

async function freeIdeas(seed: string): Promise<string[]> {
  const ideas = usernameIdeas(seed);
  const { data, error } = await supabase.from("profiles").select("username").in("username", ideas);
  if (error) throw error;
  const taken = new Set((data || []).map((r: any) => r.username));
  return ideas.filter((i) => !taken.has(i)).slice(0, 3);
}

/** GET: a few free usernames based on the member's first name. */
export async function GET(req: NextRequest) {
  try {
    const sid = readSession(req);
    if (!sid || !(await sessionExists(supabase, sid))) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }
    const { data } = await supabase.from("profiles").select("name").eq("session_id", sid).maybeSingle();
    return NextResponse.json({ suggestions: await freeIdeas(String(data?.name || "").trim().split(/\s+/)[0]) });
  } catch (err) {
    console.error("Username GET error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

/** POST { username }: sets it. An empty username removes it. */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sid = req.cookies.get("trimtrack_session")?.value || body.session_id;
    if (!sid || !(await sessionExists(supabase, sid))) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const username = cleanUsername(body.username);
    if (username) {
      const problem = usernameProblem(username);
      if (problem) return NextResponse.json({ error: problem }, { status: 400 });
    }

    const limit = await checkRateLimit("username", sid, 20, 60 * 60 * 1000);
    if (!limit.allowed) {
      return NextResponse.json({ error: "Too many changes. Try again later." }, { status: 429 });
    }

    // The unique index decides who gets a name, so two people saving at the
    // same moment cannot both win.
    const { error } = await supabase
      .from("profiles")
      .upsert(
        { session_id: sid, username: username || null, updated_at: new Date().toISOString() },
        { onConflict: "session_id" }
      );
    if (error?.code === "23505") {
      return NextResponse.json(
        { error: "That username is taken.", suggestions: await freeIdeas(username) },
        { status: 409 }
      );
    }
    if (error) throw error;

    // Posts store the author's name, so bring the old ones into line. Someone
    // who picks a username expects their real name to go from past posts too.
    const author_name = await publicName(supabase, sid);
    const updates = await Promise.all([
      supabase.from("community_posts").update({ author_name }).eq("session_id", sid),
      supabase.from("community_replies").update({ author_name }).eq("session_id", sid),
    ]);
    for (const u of updates) if (u.error) throw u.error;

    return NextResponse.json({ ok: true, username: username || null });
  } catch (err) {
    console.error("Username POST error:", err);
    return NextResponse.json({ error: "Could not save. Please try again." }, { status: 500 });
  }
}
