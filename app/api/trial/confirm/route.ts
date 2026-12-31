export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isConfirmTokenExpired } from "@/lib/confirmToken";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  // Links no longer carry the session id. Emails sent before that change do.
  const linkSession = req.nextUrl.searchParams.get("sessionId");
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://www.trimtrack.fit";

  // Only tokens from the current generator are unguessable enough to stand
  // alone. Older ones still need the session id that came with them.
  const strongToken = /^[0-9a-f]{64}\.[0-9a-z]+$/.test(token || "");

  if (!token || (!strongToken && !linkSession)) {
    return NextResponse.redirect(`${appUrl}/login?link=used`);
  }

  // Tokens issued before the expiry format have no expiry part and still
  // validate, so unclicked emails already in inboxes keep working.
  if (isConfirmTokenExpired(token)) {
    return NextResponse.redirect(`${appUrl}/login?link=expired`);
  }

  let query = supabase.from("subscriptions").select("session_id").eq("confirm_token", token);
  if (linkSession) query = query.eq("session_id", linkSession);
  const { data } = await query.maybeSingle();

  if (!data) return NextResponse.redirect(`${appUrl}/login?link=used`);

  const sessionId = data.session_id;

  await supabase.from("subscriptions").update({
    email_confirmed: true,
    confirm_token: null,
    status: "active",
    updated_at: new Date().toISOString(),
  }).eq("session_id", sessionId);

  const response = NextResponse.redirect(`${appUrl}/onboarding?confirmed=1`);
  response.cookies.set("trimtrack_session", sessionId, {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });

  return response;
}