"use client";
import { useEffect, useState } from "react";
import { C, btnStyle } from "@/components/AuthShell";

const WAIT_SECONDS = 60;

/** Sends the confirmation email again, with a pause between tries. */
export default function ResendConfirmation({ email }: { email: string }) {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "already">("idle");
  const [wait, setWait] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const send = async () => {
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/trial/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (data.alreadyConfirmed) { setState("already"); return; }
      if (!data.ok) throw new Error(res.status === 429 ? "You have asked for several emails. Please wait an hour and try again." : "");
      setState("sent");
      setWait(WAIT_SECONDS);
    } catch (e) {
      setState("idle");
      setError((e as Error)?.message || "Could not send it just now. Try again in a minute.");
    }
  };

  if (state === "already") {
    return <p role="status" style={{ color: C.acc, fontSize: 15 }}>Your email is already confirmed. You can log in.</p>;
  }
  return (
    <div>
      {state === "sent" && <p role="status" style={{ color: C.acc, fontSize: 15, marginBottom: 12 }}>Sent. Only the newest email works, so use that one.</p>}
      <button onClick={send} disabled={state === "sending" || wait > 0} style={btnStyle(state === "sending" || wait > 0)}>
        {state === "sending" ? "Sending..." : wait > 0 ? `Send again in ${wait}s` : "Send the email again"}
      </button>
      {error && <p role="alert" style={{ color: C.danger, fontSize: 14, marginTop: 12 }}>{error}</p>}
    </div>
  );
}
