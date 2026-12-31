export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { HEALTH_CONSENT_VERSION } from "@/lib/consent";
import { readSession } from "@/lib/session";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

/** POST { agreed: true, version }: records explicit consent to use health data. */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const sessionId = readSession(req);
    if (!sessionId) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    // The version proves which words were on screen.
    if (body.agreed !== true || body.version !== HEALTH_CONSENT_VERSION) {
      return NextResponse.json({ error: "Please refresh the page and tick the box to agree." }, { status: 400 });
    }
    const { data, error } = await supabase
      .from("subscriptions")
      .update({ health_consent_at: new Date().toISOString(), health_consent_version: HEALTH_CONSENT_VERSION })
      .eq("session_id", sessionId)
      .select("session_id");
    if (error) throw error;
    if (!data?.length) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Consent error:", err);
    return NextResponse.json({ error: "Could not save. Please try again." }, { status: 500 });
  }
}
