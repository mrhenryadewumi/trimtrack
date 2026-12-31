export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";
import { createConfirmToken } from "@/lib/confirmToken";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";

/** Matches the "expires in 1 hour" line in the email below. */
const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
const FORGOT_WINDOW_MS = 60 * 60 * 1000;
const FORGOT_EMAIL_LIMIT = 3;

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);
const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(req: NextRequest) {
  try {
    const { email: rawEmail } = await req.json();
    if (!rawEmail) return NextResponse.json({ ok: false, error: "Email required" }, { status: 400 });

    // Addresses are stored lowercased, and this route answers ok either way
    // to avoid disclosing who has an account — so a casing mismatch would
    // silently send nothing and look identical to success.
    const email = String(rawEmail).trim().toLowerCase();

    const [limit, byIp] = await Promise.all([
      checkRateLimit("forgot-password", email, FORGOT_EMAIL_LIMIT, FORGOT_WINDOW_MS),
      checkRateLimit("forgot-ip", getClientIp(req), 20, FORGOT_WINDOW_MS),
    ]);
    if (!limit.allowed || !byIp.allowed) {
      return NextResponse.json(
        { ok: false, error: "Too many requests. Try again later." },
        { status: 429 }
      );
    }

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "https://www.trimtrack.fit";
    // The email says one hour, so issue a token that actually lasts one hour.
    const resetToken = createConfirmToken(RESET_TOKEN_TTL_MS);

    const { data: user } = await supabase
      .from("subscriptions")
      .select("id, name")
      .eq("email", email)
      .limit(1)
      .maybeSingle();

    if (!user) {
      return NextResponse.json({ ok: true });
    }

    await supabase.from("subscriptions").update({
      confirm_token: resetToken,
      updated_at: new Date().toISOString(),
    }).eq("email", email);

    const { error: emailError } = await resend.emails.send({
      from: "TrimTrack <hello@trimtrack.fit>",
      to: email,
      subject: "Reset your TrimTrack password",
      html: `
        <div style="font-family:Arial,sans-serif;max-width:500px;margin:0 auto;padding:32px;">
          <div style="background:#1a5c38;padding:24px;border-radius:16px;text-align:center;margin-bottom:24px;">
            <h1 style="color:#b5f23d;margin:0;font-size:28px;">TrimTrack</h1>
          </div>
          <h2 style="color:#0f1f14;">Reset your password</h2>
          <p style="color:#444;line-height:1.6;">Click below to set a new password. This link expires in 1 hour.</p>
          <div style="text-align:center;margin:32px 0;">
            <a href="${appUrl}/reset-password?token=${resetToken}&email=${encodeURIComponent(email)}"
              style="background:#1a5c38;color:#b5f23d;padding:16px 32px;border-radius:12px;
              text-decoration:none;font-weight:700;font-size:16px;display:inline-block;">
              Reset my password
            </a>
          </div>
          <p style="color:#888;font-size:13px;text-align:center;">
            If you did not request this, ignore this email.
          </p>
        </div>
      `,
    });

    if (emailError) {
      console.error("Email error:", emailError);
    }

    return NextResponse.json({ ok: true });
  } catch (err: any) {
    console.error("Forgot password error:", err);
    return (console.error(err), NextResponse.json({ ok: false, error: "Server error" }, { status: 500 }));
  }
}