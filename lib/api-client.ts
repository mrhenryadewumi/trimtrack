// Client-side API helpers — called from dashboard and onboarding

// The httpOnly cookie identifies the user. The page never handles the session id.

/** Older versions kept a copy of the session id where page scripts could read it. */
export function clearStoredSession() {
  try {
    localStorage.removeItem('sessionId')
    localStorage.removeItem('trimtrack_session_id')
  } catch {}
}

// ── PROFILE ──────────────────────────────────────────────────
export async function saveProfile(profile: Record<string, unknown>) {
  const res = await fetch('/api/profile', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profile),
  })
  return res.json()
}

export async function fetchProfile() {
  const res = await fetch('/api/profile')
  return res.json()
}

// ── MEALS ─────────────────────────────────────────────────────
export async function saveMeal(meal: {
  meal_type: string
  food_name: string
  kcal: number
  protein: number
  carbs: number
  fat: number
}) {
  const res = await fetch('/api/meals', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(meal),
  })
  return res.json()
}

export async function fetchMeals(date?: string) {
  const now = new Date()
  const localDate = now.getFullYear() + '-' + String(now.getMonth()+1).padStart(2,'0') + '-' + String(now.getDate()).padStart(2,'0')
  const dateStr = date || localDate
  const res = await fetch(`/api/meals?date=${dateStr}`)
  return res.json()
}

export async function deleteMeal(id: string) {
  const res = await fetch('/api/meals', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ id })
  })
  return res.json()
}

// ── WEIGHTS ───────────────────────────────────────────────────
export async function saveWeight(weight: number) {
  const res = await fetch('/api/weights', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ weight }),
  })
  return res.json()
}

export async function fetchWeights() {
  const res = await fetch('/api/weights')
  return res.json()
}

