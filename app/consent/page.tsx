"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AuthShell, { C, btnStyle } from "@/components/AuthShell";
import HealthConsent from "@/components/HealthConsent";
import { HEALTH_CONSENT_VERSION } from "@/lib/consent";
import { COMPANY, PREVIOUS_COMPANY } from "@/lib/company";

export default function ConsentPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/profile", { credentials: "include" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) router.replace("/login");
        else if (d.healthConsent) router.replace("/dashboard");
        else setReady(true);
      })
      .catch(() => router.replace("/login"));
  }, [router]);

  const save = async () => {
    if (!agreed) { setError("Please tick the box to agree, or use one of the options below."); return; }
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/consent", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ agreed: true, version: HEALTH_CONSENT_VERSION }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      router.replace("/dashboard");
    } catch (e) {
      setError((e as Error)?.message || "Could not save. Please try again.");
      setBusy(false);
    }
  };

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" }).catch(() => {});
    window.location.href = "/login";
  };

  if (!ready) return <AuthShell><p style={{ color: C.mut, textAlign: "center" }}>Loading...</p></AuthShell>;

  const quiet = { background: "none", border: "none", color: C.body, textDecoration: "underline", cursor: "pointer", padding: "10px 12px" };
  return (
    <AuthShell>
      <div style={{ background: C.card, borderRadius: 20, padding: 28, border: `1px solid ${C.line}` }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: C.ink, margin: "0 0 8px" }}>Your health information</h1>
        <p style={{ color: C.body, fontSize: 15, lineHeight: 1.5, margin: "0 0 18px" }}>
          TrimTrack is now run by {COMPANY.name}, instead of {PREVIOUS_COMPANY}. To keep your food diary running, we need your clear agreement.
        </p>
        <HealthConsent checked={agreed} onChange={(v) => { setAgreed(v); setError(""); }} />
        {error && <p role="alert" style={{ color: C.danger, fontSize: 14, marginBottom: 14 }}>{error}</p>}
        <button onClick={save} disabled={busy} style={btnStyle(busy)}>{busy ? "Saving..." : "Agree and continue"}</button>
        <p style={{ color: C.mut, fontSize: 14, lineHeight: 1.5, margin: "18px 0 4px", textAlign: "center" }}>
          If you do not agree, TrimTrack cannot keep your diary. You can log out, or delete your account.
        </p>
        <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap" }}>
          <button onClick={logout} style={quiet}>Log out</button>
          <button onClick={() => router.push("/profile#delete")} style={quiet}>Go to delete account</button>
        </div>
      </div>
    </AuthShell>
  );
}
