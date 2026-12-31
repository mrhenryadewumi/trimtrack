"use client";
import { HEALTH_CONSENT_TEXT, HEALTH_CONSENT_WITHDRAW } from "@/lib/consent";

export default function HealthConsent({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div style={{ marginBottom: 18 }}>
      <label style={{ display: "flex", gap: 12, alignItems: "flex-start", cursor: "pointer", fontSize: 14, lineHeight: 1.5, color: "#c9d8ce" }}>
        <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} aria-describedby="consent-withdraw"
          style={{ width: 24, height: 24, flexShrink: 0, marginTop: 1, accentColor: "#b5f23d" }} />
        <span>{HEALTH_CONSENT_TEXT}</span>
      </label>
      <p id="consent-withdraw" style={{ fontSize: 13, lineHeight: 1.5, color: "#a3b3aa", margin: "8px 0 0 36px" }}>
        {HEALTH_CONSENT_WITHDRAW}{" "}
        <a href="/privacy" target="_blank" rel="noopener" style={{ color: "#b5f23d" }}>Read the privacy policy</a>
      </p>
    </div>
  );
}
