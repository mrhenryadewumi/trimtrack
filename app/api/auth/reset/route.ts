export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import bcrypt from "bcryptjs";
import { isConfirmTokenExpired } from "@/lib/confirmToken";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export async function POST(req: NextRequest) {
  try {
    const { email: rawEmail, token, password } = await req.json();
    const email = rawEmail ? String(rawEmail).trim().toLowerCase() : rawEmail;

    if (!email || !token || !password) {
      return NextResponse.json({ ok: false, error: "Missing fields" }, { status: 400 });
    }
    if (password.length < 8) {
      return NextResponse.json({ ok: false, error: "Password must be at least 8 characters" }, { status: 400 });
    }

    const [byEmail, byIp] = await Promise.all([
      checkRateLimit("reset-email", email, 10, 60 * 60 * 1000),
      checkRateLimit("reset-ip", getClientIp(req), 30, 60 * 60 * 1000),
    ]);
    if (!byEmail.allowed || !byIp.allowed) return NextResponse.json({ ok: false, error: "Too many attempts. Please try again later." }, { status: 429 });

    // The email promises the link lasts an hour; enforce it. Tokens issued
    // before the expiry format carry no expiry and still work, so links
    // already sent are not invalidated.
    if (isConfirmTokenExpired(token)) {
      return NextResponse.json(
        { ok: false, error: "That reset link has expired. Please request a new one." },
        { status: 400 }
      );
    }

    const { data: user } = await supabase
      .from("subscriptions")
      .select("id")
      .eq("email", email)
      .eq("confirm_token", token)
      .single();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Invalid or expired reset link. Please request a new one." }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await supabase.from("subscriptions").update({
      password_hash: passwordHash,
      confirm_token: null,
      email_confirmed: true,
      updated_at: new Date().toISOString(),
    }).eq("email", email);

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("Reset password error:", err);
    return (console.error(err), NextResponse.json({ ok: false, error: "Server error" }, { status: 500 }));
  }
}