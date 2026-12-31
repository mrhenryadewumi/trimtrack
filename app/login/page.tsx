"use client";
import { useEffect, useState, Suspense } from "react";
import { useRouter } from "next/navigation";
import ResendConfirmation from "@/components/ResendConfirmation";
import AuthShell, { C, inputStyle, labelStyle, btnStyle } from "@/components/AuthShell";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);
  const [linkNote, setLinkNote] = useState("");
  const router = useRouter();

  // Where a confirmation link lands when it can't be used.
  useEffect(() => {
    const link = new URLSearchParams(window.location.search).get("link");
    if (link === "expired") setLinkNote("That confirmation link has expired. Log in and we will offer to send you a new one.");
    if (link === "used") setLinkNote("That confirmation link has already been used, or a newer one was sent. If your email is confirmed, just log in. If not, log in and we will offer to send a new one.");
  }, []);

  const handleLogin = async () => {
    setError("");
    setUnconfirmed(null);
    if (!email || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (data.ok) {
        if (data.name) {
          localStorage.setItem("trimtrack_profile", JSON.stringify({ name: data.name, plan: data.plan }));
        }
        router.push("/dashboard");
      } else if (data.error === "unconfirmed") {
        setUnconfirmed(data.email || email);
      } else {
        setError(data.error || "Login failed. Please try again.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  if (unconfirmed) {
    return (
      <AuthShell>
        <div style={{ background: C.card, borderRadius: 20, padding: 32, border: `1px solid ${C.line}`, textAlign: "center" }}>
          <h2 style={{ fontSize: 22, fontWeight: 800, color: C.ink, marginBottom: 8 }}>Confirm your email</h2>
          <p style={{ color: C.body, fontSize: 14, lineHeight: 1.6, marginBottom: 20 }}>
            We have an account for <strong style={{ color: C.acc }}>{unconfirmed}</strong>, but the confirmation link has not been clicked yet.
          </p>
          <ResendConfirmation email={unconfirmed} />
          <button
            onClick={() => setUnconfirmed(null)}
            style={{ background: "none", border: "none", color: C.mut, marginTop: 20, cursor: "pointer", fontWeight: 600 }}
          >
            Back to login
          </button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell>
      <div style={{ background: C.card, borderRadius: 20, padding: 32, border: `1px solid ${C.line}` }}>
        <h2 style={{ fontSize: 22, fontWeight: 800, color: C.ink, marginBottom: 8 }}>Welcome back</h2>
        <p style={{ color: C.mut, fontSize: 14, marginBottom: linkNote ? 16 : 28 }}>Log in to continue tracking your calories.</p>
        {linkNote && (
          <p role="status" style={{ background: C.input, border: `1px solid ${C.line}`, borderRadius: 12, padding: "12px 14px", color: C.body, fontSize: 14, lineHeight: 1.5, marginBottom: 22 }}>{linkNote}</p>
        )}
        <div style={{ marginBottom: 16 }}>
          <label style={labelStyle}>Email address</label>
          <input
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError("");
            }}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            placeholder="you@email.com"
            style={inputStyle}
          />
        </div>
        <div style={{ marginBottom: 8 }}>
          <label style={labelStyle}>Password</label>
          <input
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              setError("");
            }}
            onKeyDown={(e) => e.key === "Enter" && handleLogin()}
            placeholder="Your password"
            style={inputStyle}
          />
        </div>
        <div style={{ textAlign: "right", marginBottom: 20 }}>
          <a href="/forgot-password" style={{ fontSize: 13, color: C.acc, textDecoration: "none" }}>
            Forgot password?
          </a>
        </div>
        {error && <p style={{ color: C.danger, fontSize: 13, marginBottom: 16 }}>{error}</p>}
        <button onClick={handleLogin} disabled={loading} style={{ ...btnStyle(loading), marginBottom: 16 }}>
          {loading ? "Logging in..." : "Log in"}
        </button>
        <p style={{ textAlign: "center", color: C.mut, fontSize: 13 }}>
          No account yet?{" "}
          <a href="/signup" style={{ color: C.acc, fontWeight: 600, textDecoration: "none" }}>
            Create a free account
          </a>
        </p>
      </div>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense>
      <LoginForm />
    </Suspense>
  );
}
