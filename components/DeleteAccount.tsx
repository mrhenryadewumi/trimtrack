"use client";
import { useEffect, useState } from "react";

export default function DeleteAccount() {
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  // Arriving from the consent page: open the form and bring it into view.
  useEffect(() => {
    if (window.location.hash === "#delete") setOpen(true);
  }, []);
  useEffect(() => {
    if (open && window.location.hash === "#delete") document.getElementById("confirm-delete")?.scrollIntoView({ block: "center" });
  }, [open]);

  const remove = async () => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/account", { method: "DELETE", credentials: "include" });
      const data = await res.json();
      if (!res.ok || !data.ok) throw new Error();
      try { localStorage.clear(); } catch {}
      window.location.href = "/?account=deleted";
    } catch {
      setError("Your account was not fully deleted. Please try again, or email privacy@trimtrack.fit.");
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <div id="delete" style={{ textAlign: "center", marginTop: "18px" }}>
        <button onClick={() => setOpen(true)} style={{ background: "none", border: "none", color: "#ff8a8a", fontSize: "14px", fontWeight: 600, cursor: "pointer", padding: "10px 16px" }}>Delete account</button>
      </div>
    );
  }

  return (
    <div style={{ marginTop: "18px", background: "#162a20", border: "1px solid rgba(255,138,138,0.35)", borderRadius: "22px", padding: "22px" }}>
      <h2 style={{ fontSize: "17px", fontWeight: 800, margin: "0 0 8px" }}>Delete your account?</h2>
      <p style={{ fontSize: "14px", lineHeight: 1.5, color: "#c9d8ce", margin: "0 0 16px" }}>
        This permanently removes your meals, weight history, goals, posts and account. We cannot get them back.
      </p>
      <label htmlFor="confirm-delete" style={{ display: "block", fontSize: "14px", marginBottom: "8px" }}>Type DELETE to confirm</label>
      <input id="confirm-delete" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters"
        style={{ width: "100%", boxSizing: "border-box", padding: "12px 14px", borderRadius: "12px", border: "1.5px solid rgba(255,255,255,0.2)", background: "#0e1e16", color: "#fff", marginBottom: "14px" }} />
      {error && <p role="alert" style={{ color: "#ff8a8a", fontSize: "14px", margin: "0 0 14px" }}>{error}</p>}
      <div style={{ display: "flex", gap: "10px" }}>
        <button onClick={() => { setOpen(false); setTyped(""); setError(""); }} disabled={busy} style={{ flex: 1, padding: "12px", borderRadius: "99px", border: "1px solid rgba(255,255,255,0.2)", background: "transparent", color: "#fff", fontWeight: 700, cursor: "pointer" }}>Keep it</button>
        <button onClick={remove} disabled={busy || typed.trim().toUpperCase() !== "DELETE"} style={{ flex: 1, padding: "12px", borderRadius: "99px", border: "none", background: "#ff8a8a", color: "#2a0d0d", fontWeight: 800, cursor: "pointer", opacity: busy || typed.trim().toUpperCase() !== "DELETE" ? 0.45 : 1 }}>{busy ? "Deleting" : "Delete"}</button>
      </div>
    </div>
  );
}
