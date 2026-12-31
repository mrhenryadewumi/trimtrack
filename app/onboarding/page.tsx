"use client"
import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { motion, AnimatePresence } from "framer-motion"
import { calcDailyGoal, calcWeeksToGoal } from "@/lib/calculations"
import { bodyProblem, minGoalWeight } from "@/lib/calorieSafety"
import type { UserProfile, Gender, Activity, DrinkHabit } from "@/types"

const COUNTRIES = ["Nigeria","UK","USA","Canada","Ghana","South Africa","Australia","Germany","Other"]
const GENDERS: { value: Gender; label: string }[] = [
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
  { value: "other", label: "Other" },
]
const ACTIVITIES: { value: Activity; label: string; desc: string }[] = [
  { value: "sedentary", label: "Mostly sitting", desc: "Desk job, little movement" },
  { value: "light", label: "Light walking", desc: "Some daily walking" },
  { value: "moderate", label: "Gym 2-3x per week", desc: "Regular exercise" },
  { value: "active", label: "Very active", desc: "Daily intense training" },
]
const DRINK_OPTIONS: { value: DrinkHabit; label: string }[] = [
  { value: "no", label: "No" },
  { value: "occasional", label: "Occasionally" },
  { value: "regular", label: "Regularly" },
]
const AVOID_OPTIONS = ["No beef","No pork","No fish","No chicken","No restrictions"]
const STEPS = ["About you","Your weight","Lifestyle","Review","Ready"]

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [saving, setSaving] = useState(false)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState("")
  const [justConfirmed, setJustConfirmed] = useState(false)
  const [profile, setProfile] = useState<Partial<UserProfile>>({
    name: "",
    age: 28,
    gender: "female",
    country: "",
    startWeight: 85,
    goalWeight: 70,
    height: 168,
    activity: "light",
    drink: "no",
    avoidFoods: [],
    reminders: true,
  })

  // Answers are saved to an account, so there has to be one first.
  useEffect(() => {
    setJustConfirmed(new URLSearchParams(window.location.search).has("confirmed"))
    fetch("/api/profile", { credentials: "include" })
      .then(r => (r.ok ? r.json() : null))
      .then(data => {
        if (!data) { router.replace("/signup"); return }
        if (data.healthConsent === false) { router.replace("/consent"); return }
        if (data.onboarded) { router.replace("/dashboard"); return }
        if (data.name && data.name !== "there") setProfile(p => ({ ...p, name: data.name }))
        setReady(true)
      })
      .catch(() => router.replace("/login"))
  }, [router])

  function next() {
    const age = step === 0 ? profile.age ?? NaN : null
    const body = step === 1 ? { startWeight: profile.startWeight, goalWeight: profile.goalWeight, height: profile.height } : {}
    const problem = step === 0 && !profile.name?.trim() ? "Please enter your name." : bodyProblem({ age, ...body })
    setError(problem || "")
    if (!problem) setStep(s => s + 1)
  }

  function later() {
    try { sessionStorage.setItem("trimtrack_setup_later", "1") } catch {}
    router.push("/dashboard")
  }

  function update<K extends keyof UserProfile>(key: K, val: UserProfile[K]) {
    setError("")
    setProfile(p => {
      const next = { ...p, [key]: val }
      // Keep the pair coherent: lowering the current weight must drag an
      // now-impossible goal down with it, or the stale value gets submitted
      // even though the slider renders clamped.
      const start = next.startWeight
      if (typeof next.height === "number" && typeof next.goalWeight === "number") {
        next.goalWeight = Math.max(next.goalWeight, minGoalWeight(next.height))
      }
      const goal = next.goalWeight
      if (typeof start === "number" && typeof goal === "number" && goal >= start) {
        next.goalWeight = Math.max(30, start - 1)
      }
      return next
    })
  }

  function toggleAvoid(item: string) {
    if (item === "No restrictions") { update("avoidFoods", []); return }
    const cur = profile.avoidFoods ?? []
    update("avoidFoods", cur.includes(item) ? cur.filter(x => x !== item) : [...cur, item])
  }

  function getCalGoal(): number {
    if (!profile.startWeight || !profile.goalWeight || !profile.height || !profile.age) return 1500
    return calcDailyGoal(profile as UserProfile)
  }

  function getWeeks(): number {
    if (!profile.startWeight || !profile.goalWeight) return 0
    return calcWeeksToGoal(profile as UserProfile)
  }

  async function handleFinish() {
    setSaving(true)
    const finalProfile: UserProfile = { ...(profile as UserProfile), dailyCalorieGoal: getCalGoal() }
    localStorage.setItem("trimtrack_profile", JSON.stringify(finalProfile))
    setError("")
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(finalProfile),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || "Could not save your plan. Please try again.")
      router.push("/dashboard")
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : "Could not save your plan. Please try again.")
      setSaving(false)
    }
  }

  if (!ready) return <div className="min-h-screen flex items-center justify-center bg-[#f6fbf8] text-green-800 font-semibold">Loading...</div>

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-12 bg-[#f6fbf8] text-gray-900">
      <div className="w-full max-w-lg">

        <a href="/" className="flex items-center gap-2 mb-10 justify-center" style={{textDecoration:"none"}}>
          <div className="w-8 h-8 bg-green-800 rounded-xl flex items-center justify-center">
            <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
              <path d="M3 14L7 9L10 12L14 6" stroke="#b5f23d" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
              <circle cx="14" cy="6" r="2" fill="#b5f23d"/>
            </svg>
          </div>
          <span className="text-green-800 font-extrabold text-xl">TrimTrack</span>
        </a>

        {justConfirmed && step === 0 && (
          <p role="status" className="bg-green-700 text-white font-semibold rounded-2xl px-4 py-3 mb-6 text-center">Your email is confirmed.</p>
        )}

        <div className="flex gap-2 mb-4">
          {STEPS.map((_, i) => (
            <div key={i} className="flex-1 h-1 rounded-full transition-all duration-300"
              style={{ background: i <= step ? "#1a5c38" : "#d1fae5" }} />
          ))}
        </div>
        <p className="text-xs text-green-700 font-semibold mb-6 text-center uppercase tracking-wide">
          Step {step + 1} of {STEPS.length} - {STEPS[step]}
        </p>

        <AnimatePresence mode="wait">
          {step === 0 && (
            <motion.div key="s0" initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-20}}>
              <div className="card">
                <h2 className="text-2xl font-extrabold text-gray-900 mb-1">Let us set up your plan</h2>
                <p className="text-sm text-gray-500 mb-6">Tell us about yourself so we can personalise everything.</p>
                <div className="grid grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Your name</label>
                    <input className="input-base" placeholder="e.g. Sarah" value={profile.name}
                      onChange={e => update("name", e.target.value)} />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">Age</label>
                    <input className="input-base" type="number" placeholder="28" value={Number.isFinite(profile.age) ? profile.age : ""}
                      onChange={e => update("age", parseInt(e.target.value))} min={16} max={80} />
                  </div>
                </div>
                <div className="mb-4">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2">Gender</label>
                  <div className="flex flex-wrap gap-2">
                    {GENDERS.map(g => (
                      <button key={g.value} onClick={() => update("gender", g.value)}
                        className={"pill " + (profile.gender === g.value ? "pill-active" : "")}>{g.label}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2">Country</label>
                  <div className="flex flex-wrap gap-2">
                    {COUNTRIES.map(c => (
                      <button key={c} onClick={() => update("country", c)}
                        className={"pill " + (profile.country === c ? "pill-active" : "")}>{c}</button>
                    ))}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {step === 1 && (
            <motion.div key="s1" initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-20}}>
              <div className="card">
                <h2 className="text-2xl font-extrabold text-gray-900 mb-1">Your weight goals</h2>
                <p className="text-sm text-gray-500 mb-6">We use this to calculate your daily calorie target.</p>
                {([
                  { label: "Current weight (kg)", key: "startWeight", min: 30, max: 300 },
                  // Loss-only product, so the goal cannot reach the current
                  // weight: the ceiling follows the start weight rather than
                  // sitting at a fixed 250, which is how a goal of 170 kg
                  // could be set against a start of 80.
                  {
                    label: "Goal weight (kg)",
                    key: "goalWeight",
                    min: Math.min(minGoalWeight(profile.height ?? 170), Math.max(30, (profile.startWeight ?? 80) - 1)),
                    max: Math.max(30, (profile.startWeight ?? 80) - 1),
                  },
                  { label: "Height (cm)", key: "height", min: 100, max: 250 },
                ] as { label: string; key: keyof UserProfile; min: number; max: number }[]).map(field => (
                  <div key={String(field.key)} className="mb-5">
                    <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-1.5">{field.label}</label>
                    <div className="flex items-center gap-4">
                      <input type="range" min={field.min} max={field.max} step={1}
                        value={Math.min(Math.max(profile[field.key] as number, field.min), field.max)}
                        onChange={e => update(field.key, parseInt(e.target.value))}
                        className="flex-1 accent-green-700" />
                      <span className="text-2xl font-extrabold text-gray-900 w-16 text-right">
                        {Math.min(Math.max(profile[field.key] as number, field.min), field.max)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div key="s2" initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-20}}>
              <div className="card">
                <h2 className="text-2xl font-extrabold text-gray-900 mb-1">Your lifestyle</h2>
                <p className="text-sm text-gray-500 mb-6">This affects how many calories you burn each day.</p>
                <div className="mb-5">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2">Activity level</label>
                  <div className="grid grid-cols-2 gap-2">
                    {ACTIVITIES.map(a => (
                      <button key={a.value} onClick={() => update("activity", a.value)}
                        className={"text-left px-4 py-3 rounded-2xl border transition-all " + (
                          profile.activity === a.value ? "bg-green-700 border-green-700 text-white" : "border-gray-200 hover:bg-gray-50"
                        )}>
                        <div className="font-semibold text-sm">{a.label}</div>
                        <div className={"text-xs mt-0.5 " + (profile.activity === a.value ? "text-green-100" : "text-gray-400")}>{a.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mb-5">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2">Do you drink alcohol?</label>
                  <div className="flex gap-2">
                    {DRINK_OPTIONS.map(d => (
                      <button key={d.value} onClick={() => update("drink", d.value)}
                        className={"pill " + (profile.drink === d.value ? "pill-active" : "")}>{d.label}</button>
                    ))}
                  </div>
                </div>
                <div className="mb-5">
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2">Foods you do not eat?</label>
                  <div className="flex flex-wrap gap-2">
                    {AVOID_OPTIONS.map(a => (
                      <button key={a} onClick={() => toggleAvoid(a)}
                        className={"pill " + (
                          (profile.avoidFoods ?? []).includes(a) ||
                          (a === "No restrictions" && (profile.avoidFoods ?? []).length === 0) ? "pill-active" : ""
                        )}>{a}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide block mb-2">Daily reminders?</label>
                  <div className="flex gap-2">
                    <button onClick={() => update("reminders", true)}
                      className={"pill " + (profile.reminders ? "pill-active" : "")}>Yes - morning and evening</button>
                    <button onClick={() => update("reminders", false)}
                      className={"pill " + (!profile.reminders ? "pill-active" : "")}>No thanks</button>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div key="s3" initial={{opacity:0,x:20}} animate={{opacity:1,x:0}} exit={{opacity:0,x:-20}}>
              <div className="card">
                <h2 className="text-2xl font-extrabold text-gray-900 mb-1">Your plan is ready</h2>
                <p className="text-sm text-gray-500 mb-6">Here is what TrimTrack calculated for you.</p>
                <div className="grid grid-cols-2 gap-3 mb-5">
                  {([
                    { label: "Daily calorie goal", val: getCalGoal().toLocaleString() + " kcal", highlight: true },
                    { label: "Weeks to goal", val: getWeeks() + " weeks" },
                    { label: "To lose", val: Math.max(0, (profile.startWeight ?? 0) - (profile.goalWeight ?? 0)) + " kg" },
                    { label: "Meal culture", val: profile.country || "Global" },
                  ] as { label: string; val: string; highlight?: boolean }[]).map(s => (
                    <div key={s.label} className={"rounded-2xl p-4 " + (s.highlight ? "bg-green-700" : "bg-green-50")}>
                      <div className={"text-xs font-semibold uppercase mb-1 " + (s.highlight ? "text-green-100" : "text-gray-500")}>{s.label}</div>
                      <div className={"text-xl font-extrabold " + (s.highlight ? "text-white" : "text-gray-900")}>{s.val}</div>
                    </div>
                  ))}
                </div>
                <div className="text-sm text-gray-600 space-y-1">
                  <div>Reminders: <strong>{profile.reminders ? "Morning and evening" : "Off"}</strong></div>
                  <div>Activity: <strong>{profile.activity}</strong></div>
                </div>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div key="s4" initial={{opacity:0,scale:0.95}} animate={{opacity:1,scale:1}} exit={{opacity:0}}>
              <div className="card text-center">
                <div className="w-20 h-20 bg-lime-400 rounded-full flex items-center justify-center mx-auto mb-6 text-3xl font-bold text-green-900">
                  {profile.name ? profile.name.charAt(0).toUpperCase() : "T"}
                </div>
                <h2 className="text-2xl font-extrabold text-gray-900 mb-2">
                  Your plan is ready, {profile.name || "friend"}!
                </h2>
                <p className="text-sm text-gray-400 mb-6">Here is what TrimTrack calculated for you</p>
                <div className="bg-green-700 rounded-3xl p-6 mb-4 text-center">
                  <div className="text-green-200 text-sm font-medium mb-1">Your daily calorie goal</div>
                  <div className="text-6xl font-extrabold text-white">{getCalGoal().toLocaleString()}</div>
                  <div className="text-green-200 text-sm mt-1">kcal per day</div>
                </div>
                <div className="grid grid-cols-2 gap-3 mb-4">
                  <div className="bg-green-50 rounded-2xl p-4 text-left">
                    <div className="text-xs text-gray-400 mb-1">To lose</div>
                    <div className="text-2xl font-extrabold text-gray-900">
                      {Math.max(0,(profile.startWeight??0)-(profile.goalWeight??0))} kg
                    </div>
                  </div>
                  <div className="bg-green-50 rounded-2xl p-4 text-left">
                    <div className="text-xs text-gray-400 mb-1">Estimated time</div>
                    <div className="text-2xl font-extrabold text-gray-900">{getWeeks()} weeks</div>
                  </div>
                  <div className="bg-green-50 rounded-2xl p-4 text-left">
                    <div className="text-xs text-gray-400 mb-1">Meal culture</div>
                    <div className="text-lg font-extrabold text-gray-900">{profile.country || "Global"}</div>
                  </div>
                  <div className="bg-green-50 rounded-2xl p-4 text-left">
                    <div className="text-xs text-gray-400 mb-1">Reminders</div>
                    <div className="text-lg font-extrabold text-gray-900">
                      {profile.reminders ? "Morning + evening" : "Off"}
                    </div>
                  </div>
                </div>
                <div className="bg-lime-50 border border-lime-200 rounded-2xl px-4 py-3 mb-4">
                  <div className="text-sm font-semibold text-green-800">
                    At this pace you could reach {profile.goalWeight} kg by{" "}
                    <strong>
                      {new Date(Date.now() + getWeeks()*7*24*60*60*1000).toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric"})}
                    </strong>
                  </div>
                </div>
                <p className="text-xs text-gray-400">TrimTrack understands your food.</p>
              </div>
            </motion.div>
          )}

        </AnimatePresence>

        {error && <p role="alert" className="text-sm font-semibold text-red-700 mt-5 text-center">{error}</p>}

        <div className="flex justify-between items-center mt-6">
          {step > 0 && step < 4 ? (
            <button onClick={() => { setError(""); setStep(s => s-1) }} className="btn-secondary">Back</button>
          ) : <div />}
          {step < 3 ? (
            <button onClick={next} className="btn-primary">Continue</button>
          ) : step === 3 ? (
            <button onClick={() => setStep(4)} className="btn-primary">See my plan</button>
          ) : (
            <button onClick={handleFinish} disabled={saving} className="btn-primary w-full py-4 text-base">
              {saving ? "Setting up..." : "Start tracking now"}
            </button>
          )}
        </div>

        <div className="text-center mt-4">
          <button onClick={later} className="text-green-800 underline px-4 py-2">I will do this later</button>
        </div>

      </div>
    </div>
  )
}