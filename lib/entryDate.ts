const DAY_MS = 24 * 60 * 60 * 1000;
const BACKDATE_LIMIT_DAYS = 90;

/**
 * The day an entry belongs to. Phones send their own local date, because just
 * after midnight in Lagos or London the server's UTC clock can still say
 * yesterday. No local date is ever more than a day ahead of UTC, so one day
 * ahead is allowed and nothing beyond it. Falls back to UTC when no date is
 * sent, and returns null when the date is not valid.
 */
export function resolveEntryDate(raw: unknown): string | null {
  const today = new Date().toISOString().split("T")[0];
  if (raw === undefined || raw === null || raw === "") return today;
  if (typeof raw !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;

  const asked = Date.parse(`${raw}T00:00:00Z`);
  if (!Number.isFinite(asked) || new Date(asked).toISOString().slice(0, 10) !== raw) return null;

  const daysAhead = (asked - Date.parse(`${today}T00:00:00Z`)) / DAY_MS;
  if (daysAhead > 1 || daysAhead < -BACKDATE_LIMIT_DAYS) return null;
  return raw;
}
