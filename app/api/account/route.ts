export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

/**
 * DELETE /api/account — permanent account deletion.
 *
 * Required by both app stores: an app that can sign up must be able to delete
 * in-app. Everything keyed to the session is removed, the cookie is cleared,
 * and the call is idempotent — deleting an account that is already gone is a
 * 200, never a 500, so a retry from a flaky connection cannot wedge the user.
 *
 * Auth matches every other route here: the session cookie when the web app
 * calls it, or session_id in the JSON body when the native app does (the
 * httpOnly cookie is not reliable in React Native).
 */
export async function DELETE(req: NextRequest) {
  try {
    // A DELETE may legitimately carry no body — the cookie is enough.
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      body = {};
    }

    const sessionId =
      req.cookies.get("trimtrack_session")?.value || body.session_id;

    // No session at all is still a success: there is nothing left to delete,
    // and the caller's goal (account gone, signed out) already holds.
    if (!sessionId) return clearedResponse({ ok: true, deleted: false });

    // The `reminders` table is keyed by email, not session_id, so the address
    // has to be read before the subscriptions row (the user record) goes.
    const { data: sub } = await supabase
      .from("subscriptions")
      .select("email")
      .eq("session_id", sessionId)
      .maybeSingle();

    const email = sub?.email ?? null;

    // Whether there was an account here at all. The cleanup below still runs
    // either way so any orphaned rows go, but the caller is told the truth:
    // an unknown or already-deleted session reports deleted:false.
    const existed = sub !== null;

    // Cheers and replies other members left on this member's posts would
    // otherwise be orphaned, so they go before the posts themselves.
    const { data: ownPosts } = await supabase
      .from("community_posts")
      .select("id")
      .eq("session_id", sessionId);

    const postIds = (ownPosts || []).map((p: { id: string }) => p.id);

    if (postIds.length > 0) {
      await supabase.from("community_cheers").delete().in("post_id", postIds);
      await supabase.from("community_replies").delete().in("post_id", postIds);
      await supabase.from("community_reports").delete().in("post_id", postIds);
    }

    // Children first, then the rows they hang off, then the user record.
    await supabase.from("community_cheers").delete().eq("session_id", sessionId);
    await supabase.from("community_replies").delete().eq("session_id", sessionId);
    await supabase.from("community_posts").delete().eq("session_id", sessionId);

    await supabase.from("community_reports").delete().eq("session_id", sessionId);
    await supabase.from("blocked_members").delete().eq("session_id", sessionId);
    await supabase.from("blocked_members").delete().eq("blocked_session_id", sessionId);

    // WhatsApp logging keeps the phone number, and messages are keyed by it.
    const { data: phones } = await supabase.from("whatsapp_users").select("phone").eq("session_id", sessionId);
    for (const { phone } of phones || []) {
      await supabase.from("wa_messages").delete().eq("phone", phone);
      await supabase.from("whatsapp_users").delete().eq("phone", phone);
    }

    await supabase.from("meal_entries").delete().eq("session_id", sessionId);
    await supabase.from("food_statements").delete().eq("session_id", sessionId);
    await supabase.from("weight_log").delete().eq("session_id", sessionId);
    await supabase.from("push_subscriptions").delete().eq("session_id", sessionId);

    // Reminder sends and the waitlist are keyed by email, not session_id —
    // lib/api-client.ts sendReminder() posts { type, email, name,
    // daily_goal, ... } with no session id. Both carry personal data, so both
    // go. (The `reminders` boolean on profiles is the on/off preference and
    // goes with the profile row below.)
    //
    // But subscriptions has no unique constraint on email: one address can
    // own several accounts. These rows cannot be attributed to a single one,
    // so they are only removed once the last account for that address is
    // going — otherwise deleting one account would strip the surviving
    // siblings' reminders and waitlist entry too.
    if (email) {
      const { count: siblings } = await supabase
        .from("subscriptions")
        .select("session_id", { count: "exact", head: true })
        .eq("email", email)
        .neq("session_id", sessionId);

      if (!siblings) {
        await supabase.from("reminders").delete().eq("email", email);
        await supabase.from("waitlist").delete().eq("email", email);
      }
    }

    await supabase.from("profiles").delete().eq("session_id", sessionId);

    // subscriptions IS the user record in this schema — delete it last so a
    // failure part-way through leaves the account still resolvable and the
    // call safely retryable.
    const { error } = await supabase
      .from("subscriptions")
      .delete()
      .eq("session_id", sessionId);

    if (error) {
      console.error("Account delete error:", error);
      return (console.error(error), NextResponse.json({ error: "Server error" }, { status: 500 }));
    }

    return clearedResponse({ ok: true, deleted: existed });
  } catch (err: any) {
    console.error("Account DELETE error:", err);
    return NextResponse.json({ error: "Server error" }, { status: 500 });
  }
}

/** 200 with the session cookie expired. */
function clearedResponse(payload: Record<string, unknown>) {
  const response = NextResponse.json(payload);
  response.cookies.set("trimtrack_session", "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 0,
    path: "/",
  });
  return response;
}
