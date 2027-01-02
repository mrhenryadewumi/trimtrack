"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { renderShareCard, shareText, SHARE_URL, type ShareCard } from "@/lib/shareCard";

const INVITE = "I'm using TrimTrack to track my food. You take a photo of your meal and it works out the calories. It's completely free:";

async function copyLink(): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(SHARE_URL);
    return true;
  } catch {
    return false;
  }
}

export default function ShareSheet({ card, username, onClose }: { card: ShareCard; username?: string | null; onClose: () => void }) {
  const [showCalories, setShowCalories] = useState(true);
  const [showPhoto, setShowPhoto] = useState(true);
  const [showName, setShowName] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [note, setNote] = useState("");
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  // The parent rebuilds this object on every render, so compare by content.
  const cardKey = JSON.stringify(card);

  useEffect(() => {
    let live = true;
    let url = "";
    setFile(null);
    setNote("");
    renderShareCard(JSON.parse(cardKey) as ShareCard, { showCalories, showPhoto, username: showName ? username : null })
      .then((blob) => {
        if (!live) return;
        url = URL.createObjectURL(blob);
        setPreview(url);
        setFile(new File([blob], "trimtrack.png", { type: "image/png" }));
      })
      .catch(() => { if (live) setNote("Could not make the picture. Please try again."); });
    return () => { live = false; if (url) URL.revokeObjectURL(url); };
  }, [cardKey, showCalories, showPhoto, showName, username]);

  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    dialogRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") closeRef.current(); };
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("keydown", onKey); before?.focus?.(); };
  }, []);

  const canShareImage = !!file && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });

  const save = () => {
    if (!preview) return;
    const a = document.createElement("a");
    a.href = preview;
    a.download = "trimtrack.png";
    a.click();
    setNote("If it did not save, press and hold the picture instead.");
  };

  const share = async () => {
    if (!file) return;
    try {
      await navigator.share({ files: [file], text: shareText(card) });
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setNote("Sharing did not open. Save the picture instead.");
    }
  };

  const quiet = { flex: 1, padding: "12px 8px", borderRadius: "99px", border: "1px solid rgba(255,255,255,0.16)", background: "transparent", color: "#c9d8ce", fontSize: "13px", fontWeight: 700, cursor: "pointer", minHeight: "44px", textAlign: "center" as const, textDecoration: "none" };
  const check = { display: "flex", alignItems: "center", gap: "10px", fontSize: "14px", color: "#fff", minHeight: "40px", cursor: "pointer" };

  return createPortal(
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 100, background: "rgba(0,0,0,0.75)", display: "flex", alignItems: "flex-end", justifyContent: "center", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
      <div ref={dialogRef} role="dialog" aria-modal="true" aria-label="Share" tabIndex={-1} onClick={(e) => e.stopPropagation()}
        style={{ width: "100%", maxWidth: "440px", maxHeight: "100dvh", overflowY: "auto", background: "#0e1e16", borderRadius: "24px 24px 0 0", padding: "16px 20px calc(20px + env(safe-area-inset-bottom))", color: "#fff", outline: "none" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
          <div style={{ fontSize: "17px", fontWeight: 800 }}>Share</div>
          <button onClick={onClose} aria-label="Close" style={{ width: "44px", height: "44px", marginRight: "-10px", background: "none", border: "none", color: "#a3b3aa", fontSize: "24px", cursor: "pointer" }}>{String.fromCharCode(215)}</button>
        </div>

        <div style={{ height: "min(46dvh, 420px)", display: "flex", justifyContent: "center", alignItems: "center", marginBottom: "10px" }}>
          {preview
            ? <img src={preview} alt="Preview of the picture you will share" style={{ maxHeight: "100%", maxWidth: "100%", borderRadius: "16px", opacity: file ? 1 : 0.5 }} />
            : <span style={{ color: "#a3b3aa", fontSize: "14px" }}>Making your picture...</span>}
        </div>

        <label style={check}>
          <input type="checkbox" checked={showCalories} onChange={(e) => setShowCalories(e.target.checked)} style={{ width: "20px", height: "20px", accentColor: "#b5f23d" }} />
          Show my calories
        </label>
        {card.kind === "meal" && card.photo && (
          <label style={check}>
            <input type="checkbox" checked={showPhoto} onChange={(e) => setShowPhoto(e.target.checked)} style={{ width: "20px", height: "20px", accentColor: "#b5f23d" }} />
            Show my photo
          </label>
        )}

        {username ? (
          <label style={check}>
            <input type="checkbox" checked={showName} onChange={(e) => setShowName(e.target.checked)} style={{ width: "20px", height: "20px", accentColor: "#b5f23d" }} />
            Show @{username}
          </label>
        ) : (
          <a href="/profile" style={{ ...check, color: "#b5f23d", fontWeight: 700 }}>Choose a username to show here</a>
        )}

        <button onClick={canShareImage ? share : save} disabled={!file}
          style={{ width: "100%", padding: "15px", margin: "10px 0", background: "#b5f23d", color: "#0a1310", border: "none", borderRadius: "99px", fontSize: "15px", fontWeight: 800, cursor: "pointer", opacity: file ? 1 : 0.6 }}>
          {canShareImage ? "Share picture" : "Save picture"}
        </button>
        <div style={{ display: "flex", gap: "8px" }}>
          {canShareImage && <button onClick={save} style={quiet}>Save picture</button>}
          <button onClick={async () => setNote((await copyLink()) ? "Link copied." : `Copy this link: ${SHARE_URL}`)} style={quiet}>Copy app link</button>
        </div>
        <div role="status" style={{ minHeight: "20px", marginTop: "10px", fontSize: "13px", color: "#a3b3aa", textAlign: "center" }}>{note}</div>
      </div>
    </div>,
    document.body
  );
}

export function InviteButton() {
  const [note, setNote] = useState("");
  const invite = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "TrimTrack", text: INVITE, url: SHARE_URL });
        return;
      } catch (e) {
        if ((e as Error)?.name === "AbortError") return;
      }
    }
    setNote((await copyLink()) ? "Link copied. Paste it to a friend." : `Copy this link: ${SHARE_URL}`);
  };
  return (
    <div style={{ marginBottom: "12px" }}>
      <button onClick={invite} style={{ width: "100%", padding: "14px", background: "transparent", color: "#b5f23d", border: "1.5px solid rgba(181,242,61,0.4)", borderRadius: "99px", fontSize: "14px", fontWeight: 800, cursor: "pointer" }}>
        Invite a friend
      </button>
      <div role="status" style={{ fontSize: "13px", color: "#a3b3aa", textAlign: "center", marginTop: note ? "8px" : 0 }}>{note}</div>
    </div>
  );
}
