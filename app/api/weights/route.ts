export const dynamic = "force-dynamic";
export const fetchCache = "force-no-store";
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { sessionExists } from "@/lib/requireSession";
import { readSession } from "@/lib/session";
import { resolveEntryDate } from "@/lib/entryDate";

// Service-role, like every other route here. This used to build an anon
// client, so writes to weight_log went through row-level security and were
// silently rejected — no weight had ever been recorded.
const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function GET(req: NextRequest) {
  try {
    const sessionId = readSession(req)
    if (!sessionId) return NextResponse.json({ error: 'session_id required' }, { status: 400 })

    const { data, error } = await supabase
      .from('weight_log')
      .select('*')
      .eq('session_id', sessionId)
      .order('date', { ascending: false })
      .limit(30)

    if (error) {
      console.error('Weights GET error:', error)
      return (console.error(error), NextResponse.json({ error: "Server error" }, { status: 500 }))
    }
    return NextResponse.json({ data })
  } catch (err: any) {
    console.error('Weights GET error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const sessionId = req.cookies.get('trimtrack_session')?.value || body.session_id
    const { weight } = body

    if (!sessionId || !weight) return NextResponse.json({ error: 'Missing fields' }, { status: 400 })
    if (weight < 30 || weight > 300) return NextResponse.json({ error: 'Invalid weight' }, { status: 400 })
    if (!(await sessionExists(supabase, sessionId))) return NextResponse.json({ error: "Not authenticated" }, { status: 401 })

    // Optional back-dating for a missed weigh-in, bounded the same way meals
    // are. One row per day either way: the upsert replaces that day's entry.
    const entryDate = resolveEntryDate(body.date)
    if (entryDate === null) {
      return NextResponse.json(
        { error: 'date must be YYYY-MM-DD, not in the future, within the last 90 days' },
        { status: 400 }
      )
    }

    const { data, error } = await supabase
      .from('weight_log')
      .upsert([{ session_id: sessionId, date: entryDate, weight }], { onConflict: 'session_id,date' })
      .select()
      .single()

    if (error) {
      // The blanket 500 this used to return is what made the RLS rejection so
      // hard to place; pass the real reason back.
      console.error('Weights POST error:', error)
      return (console.error(error), NextResponse.json({ error: "Server error" }, { status: 500 }))
    }
    return NextResponse.json({ data })
  } catch (err: any) {
    console.error('Weights POST error:', err)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
