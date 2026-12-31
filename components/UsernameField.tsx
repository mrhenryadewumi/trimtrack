"use client";
import { useEffect, useState } from "react";

export default function UsernameField({ value, onSaved }: { value: string | null; onSaved: (username: string | null) => void }) {
  const [draft, setDraft] = useState(value || "");
  const [ideas, setIdeas] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [bad, setBad] = useState(false);

  useEffect(() => {
    if (value) return;
    fetch("/api/username", { credentials: "include" })
      .then((r) => r.json())
      .then((d) => setIdeas(d.suggestions || []))
      .catch(() => {});
  }, [value]);

  const save = async () => {
    setBusy(true);
    setNote("");
    try {
      const res = await fetch("/api/username", {
        method: "POST", credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: draft }),
      });
      const data = await res.json();
      setBad(!data.ok);
      setIdeas(data.suggestions || []);
      if (data.ok) {
        setDraft(data.username || "");
        setNote(data.username ? "Username saved." : "Username removed.");
        onSaved(data.username);
      } else setNote(data.error || "Could not save. Please try again.");
    } catch {
      setBad(true);
      setNote("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  const changed = draft !== (value || "");

  return (
    <div style={{ marginBottom: "16px" }}>
      <label htmlFor="username" style={{ fontSize: "10px", fontWeight: 700, color: "#5f7269", display: "block", marginBottom: "7px", textTransform: "uppercase", letterSpacing: "0.1em" }}>Username</label>
      <div style={{ display: "flex", gap: "8px" }}>
        <div style={{ flex: 1, minWidth: 0, display: "flex", alignItems: "center", background: "#0e1e16", border: "1.5px solid rgba(255,255,255,0.13)", borderRadius: "12px", paddingLeft: "14px" }}>
          <span style={{ color: "#8a9a92", fontSize: "16px" }}>@</span>
          <input id="username" value={draft} maxLength={20} autoCapitalize="none" autoCorrect="off" autoComplete="off" spellCheck={false} aria-describedby="username-note"
            onChange={(e) => { setDraft(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "")); setNote(""); }}
            onKeyDown={(e) => { if (e.key === "Enter" && changed && !busy) save(); }}
            style={{ flex: 1, minWidth: 0, padding: "12px 14px 12px 3px", border: "none", outline: "none", background: "transparent", color: "#fff", fontSize: "16px" }} />
        </div>
        <button onClick={save} disabled={!changed || busy}
          style={{ padding: "0 18px", minHeight: "46px", borderRadius: "12px", border: "none", background: "#b5f23d", color: "#0a1310", fontSize: "14px", fontWeight: 800, cursor: "pointer", opacity: !changed || busy ? 0.45 : 1 }}>
          {busy ? "Saving" : "Save"}
        </button>
      </div>
      {ideas.length > 0 && (
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap", marginTop: "10px" }}>
          {ideas.map((i) => (
            <button key={i} onClick={() => { setDraft(i); setNote(""); }}
              style={{ padding: "9px 14px", minHeight: "40px", borderRadius: "99px", background: "rgba(181,242,61,0.12)", border: "1px solid rgba(181,242,61,0.2)", color: "#b5f23d", fontSize: "13px", fontWeight: 700, cursor: "pointer" }}>@{i}</button>
          ))}
        </div>
      )}
      <div id="username-note" role="status" style={{ fontSize: "12px", lineHeight: 1.5, marginTop: "8px", color: note && bad ? "#ff8a8a" : "#a3b3aa" }}>
        {note || "Shown in Community instead of your name, and on pictures you share if you choose."}
      </div>
    </div>
  );
}
