"use client";
import { useState, useEffect } from "react";
import ResendConfirmation from "@/components/ResendConfirmation";
import HealthConsent from "@/components/HealthConsent";
import { HEALTH_CONSENT_VERSION } from "@/lib/consent";
import AuthShell, { C, inputStyle, labelStyle, btnStyle } from "@/components/AuthShell";

export default function SignupPage() {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const profile = localStorage.getItem("trimtrack_profile");
    if (profile) {
      try {
        const p = JSON.parse(profile);
        if (p.name) setName(p.name);
      } catch {}
    }
  }, []);

  const handleSubmit = async () => {
    setError("");
    if (!email || !email.includes("@")) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!password || password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (!agreed) {
      setError("Please tick the box so we can keep your food diary.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/trial", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, name, password, healthConsentVersion: HEALTH_CONSENT_VERSION }),
      });
      const data = await res.json();
      if (data.ok) setSent(true);
      else setError(data.error || "Something went wrong. Please try again.");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <AuthShell>
        <div style={{ textAlign: "center" }}>
          <h1 style={{ fontSize: 24, fontWeight: 800, color: C.ink, marginBottom: 12 }}>
            Check your email
          </h1>
          <p style={{ color: C.body, lineHeight: 1.7, marginBottom: 8 }}>
            We sent a confirmation link to <strong style={{ color: C.acc }}>{email}</strong>
          </p>
          <p style={{ color: C.mut, fontSize: 14 }}>
            Tap the link in the email to activate your account. It lasts 7 days. Check your spam folder if you do not see it.
          </p>
          <div style={{ marginTop: 24 }}>
            <ResendConfirmation email={email.trim().toLowerCase()} />
          </div>
          <button onClick={() => setSent(false)} style={{ background: "none", border: "none", color: C.body, textDecoration: "underline", cursor: "pointer", marginTop: 16, padding: "10px 12px" }}>
            Wrong email address? Change it
          </button>
          <a href="/login" style={{ display: "block", marginTop: 12, color: C.acc, fontWeight: 600, textDecoration: "none" }}>
            Go to login
          </a>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <div style={{ background: C.card, borderRadius: 20, padding: 32, border: `1px solid ${C.line}` }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, color: C.ink, marginBottom: 8 }}>
          Create a free account
        </h2>
        <p style={{ color: C.mut, fontSize: 14, marginBottom: 24, lineHeight: 1.6 }}>
          Completely free. No card needed.
        </p>

        <div style={{ marginBottom: 14 }}>
          <label style={labelStyle}>Your name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Henry"
            style={inputStyle}
          />
        </div>

        <div style={{ marginBottom: 14 }}>
          <label style={labelStyle}>Email address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
            placeholder="you@email.com"
            style={inputStyle}
          />
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={labelStyle}>Create password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError("");
            }}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            placeholder="At least 8 characters"
            style={inputStyle}
          />
        </div>

        <HealthConsent checked={agreed} onChange={(v) => { setAgreed(v); setError(""); }} />

        {error && <p role="alert" style={{ color: C.danger, fontSize: 13, marginBottom: 16 }}>{error}</p>}

        <button onClick={handleSubmit} disabled={loading} style={{ ...btnStyle(loading), marginBottom: 16 }}>
          {loading ? "Creating account..." : "Create account"}
        </button>
        <p style={{ fontSize: 13, lineHeight: 1.5, color: C.mut, margin: "0 0 16px" }}>
          By creating an account you confirm you are 16 or over and accept the{" "}
          <a href="/terms" target="_blank" rel="noopener" style={{ color: C.acc }}>terms</a>.
        </p>

        <div style={{ borderTop: `1px solid ${C.line}`, paddingTop: 16 }}>
          {["Photograph the plate", "Calories from food tables, not guesses", "West African dishes in the list", "No credit card"].map((f) => (
            <div key={f} style={{ fontSize: 13, color: C.body, padding: "3px 0", display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ color: C.acc, fontWeight: 700 }}>+</span> {f}
            </div>
          ))}
        </div>
      </div>
      <p style={{ textAlign: "center", color: C.mut, fontSize: 12, marginTop: 16 }}>
        Already have an account?{" "}
        <a href="/login" style={{ color: C.acc, fontWeight: 600, textDecoration: "none" }}>
          Log in
        </a>
      </p>
      <p style={{ textAlign: "center", color: C.faint, fontSize: 12, marginTop: 8 }}>
        TrimTrack is free. If that ever changes, we will tell you first.
      </p>
    </AuthShell>
  );
}
