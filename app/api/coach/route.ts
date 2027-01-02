export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { resolveEntryDate } from "@/lib/entryDate";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

/**
 * Generous enough that nobody having a real conversation will ever see it,
 * low enough that a script can't run up a bill overnight.
 */
const DAILY_COACH_LIMIT = 40;

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sessionId = req.cookies.get("trimtrack_session")?.value || body.session_id;
    if (!sessionId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const message = (body.message || "").trim();
    if (!message) return NextResponse.json({ error: "Empty message" }, { status: 400 });
    if (message.length > 2000) return NextResponse.json({ error: "Message too long" }, { status: 413 });
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];

    const today = new Date().toISOString().split("T")[0];
    // Which meals count as "today" follows the user's calendar, not the server's.
    const mealDay = resolveEntryDate(body.date) ?? today;
    const [{ data: profile }, { data: sub }, { data: meals }] = await Promise.all([
      supabase.from("profiles").select("*").eq("session_id", sessionId).maybeSingle(),
      supabase
        .from("subscriptions")
        .select("name, coach_count_today, coach_date")
        .eq("session_id", sessionId)
        .maybeSingle(),
      supabase
        .from("meal_entries")
        .select("food_name, kcal, protein, meal_type")
        .eq("session_id", sessionId)
        .eq("date", mealDay),
    ]);

    // An unresolvable session is not authenticated, whatever it claims.
    if (!sub) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const usedToday = sub.coach_date === today ? sub.coach_count_today || 0 : 0;
    if (usedToday >= DAILY_COACH_LIMIT) {
      return NextResponse.json(
        { error: "You've reached today's coach limit. It resets at midnight.", limitReached: true },
        { status: 429 }
      );
    }

    const name = profile?.name || sub?.name || "friend";
    const goal = profile?.daily_calorie_goal || 1500;
    const eaten = (meals || []).reduce((s: number, m: any) => s + (m.kcal || 0), 0);
    const protein = Math.round((meals || []).reduce((s: number, m: any) => s + (m.protein || 0), 0));
    const mealList =
      (meals || []).map((m: any) => `${m.meal_type}: ${m.food_name} ${m.kcal} kcal`).join("; ") ||
      "nothing logged yet";

    const system =
      `You are Trim, the warm, practical AI nutrition coach inside TrimTrack, a calorie tracker for people eating food from anywhere in the world, African dishes included. ` +
      `Live user context: name ${name}; daily budget ${goal} kcal; eaten ${eaten} kcal today (${mealList}); ` +
      `${Math.max(0, goal - eaten)} kcal remaining; protein ${protein}g today; ` +
      `current weight ${profile?.start_weight ?? "unknown"} kg, goal ${profile?.goal_weight ?? "unknown"} kg; activity: ${profile?.activity || "light"}. ` +
      `Answer in 1-3 short sentences, concrete and encouraging, suggesting foods like the ones they have logged today; never assume their country or cuisine. ` +
      `Plain text only - no markdown, no lists. Never invent data not in this context. You are not a doctor; for medical questions, say so briefly.`;

    // Counted before the call, for the same reason as the scan route.
    await supabase
      .from("subscriptions")
      .update({ coach_count_today: usedToday + 1, coach_date: today })
      .eq("session_id", sessionId);

    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "x-api-key": process.env.ANTHROPIC_API_KEY!,
        "anthropic-version": "2023-06-01",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model: "claude-haiku-4-5",
        max_tokens: 300,
        system,
        messages: [...history, { role: "user", content: message }],
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("Anthropic error:", res.status, errText);
      return NextResponse.json({ error: "Coach unavailable right now" }, { status: 502 });
    }
    const data = await res.json();
    return NextResponse.json({ reply: data.content?.[0]?.text || "" });
  } catch (err: any) {
    return (console.error(err), NextResponse.json({ error: "Server error" }, { status: 500 }));
  }
}
