import type { SupabaseClient } from "@supabase/supabase-js";

const RESERVED = ["admin", "administrator", "support", "official", "moderator", "staff", "help", "trim", "member", "team"];

export function cleanUsername(raw: unknown): string {
  return String(raw ?? "").trim().replace(/^@+/, "").toLowerCase();
}

/** Returns a message to show the member, or null when the username is fine. */
export function usernameProblem(name: string): string | null {
  if (name.length < 3) return "Use at least 3 characters.";
  if (name.length > 20) return "Use 20 characters or fewer.";
  if (!/^[a-z0-9_]+$/.test(name)) return "Use only letters, numbers and underscores.";
  if (RESERVED.includes(name) || name.includes("trimtrack")) return "That username is reserved. Try another.";
  return null;
}

/** Username ideas built from a word. The caller checks which are free. */
export function usernameIdeas(seed: string): string[] {
  const base = seed.normalize("NFKD").toLowerCase().replace(/[^a-z0-9_]/g, "").slice(0, 12) || "foodie";
  const n = () => Math.floor(10 + Math.random() * 990);
  return [base, `${base}_eats`, `${base}_trims`, `${base}${n()}`, `${base}${n()}`, `${base}_${n()}`]
    .filter((s, i, all) => !usernameProblem(s) && all.indexOf(s) === i);
}

/**
 * The name other members see. A username always wins over the real name, and
 * a plain name can't start with @, so nobody can pose as someone's username.
 */
export async function publicName(supabase: SupabaseClient, sessionId: string): Promise<string> {
  const { data: prof } = await supabase.from("profiles").select("*").eq("session_id", sessionId).maybeSingle();
  if (prof?.username) return `@${prof.username}`;
  let name = prof?.name;
  if (!name) {
    const { data: sub } = await supabase.from("subscriptions").select("name").eq("session_id", sessionId).maybeSingle();
    name = sub?.name;
  }
  return String(name || "").replace(/^[@\s]+/, "") || "Member";
}
