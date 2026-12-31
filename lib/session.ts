import type { NextRequest } from "next/server";

/**
 * Finds the caller's session id. It works like a password, so it must never
 * be put in a web address: addresses end up in server logs and browser history.
 *
 * Website: the httpOnly cookie. Mobile app: "Authorization: Bearer <id>".
 *
 * The query-string fallback exists only for mobile builds 1.0.0 and older,
 * which send ?session_id=. Delete it once nobody uses those builds.
 */
export function readSession(req: NextRequest): string | null {
  const cookie = req.cookies.get("trimtrack_session")?.value;
  if (cookie) return cookie;
  const bearer = req.headers.get("authorization")?.match(/^Bearer\s+(\S+)$/i)?.[1];
  if (bearer) return bearer;
  return req.nextUrl.searchParams.get("session_id");
}
