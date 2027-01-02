import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));

function walk(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".next" || name === "design_handoff") continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, acc);
    else acc.push(p);
  }
  return acc;
}

function read(rel) {
  return readFileSync(join(ROOT, rel), "utf8");
}

function sourceFiles() {
  return walk(join(ROOT, "app")).concat(walk(join(ROOT, "components")), walk(join(ROOT, "lib")));
}

test("JSX does not put a string-object where a child should be (the Vercel crash)", () => {
  const hits = [];
  for (const file of sourceFiles()) {
    if (!/\.(tsx|jsx)$/.test(file)) continue;
    const text = readFileSync(file, "utf8");
    const lines = text.split("\n");
    lines.forEach((line, i) => {
      // Double-brace string objects as JSX children failed the production build.
      if (/>\s*\{\s*\{\s*["']/.test(line) || /\{\s*\{\s*["']\\?u00/.test(line)) {
        hits.push(`${file.replace(ROOT, "")}:${i + 1}:${line.trim()}`);
      }
    });
  }
  assert.deepEqual(hits, [], `invalid JSX object-children:\n${hits.join("\n")}`);
});

test("homepage and sign-up say completely free, with no trial, prices or waitlist", () => {
  const home = read("app/page.tsx");
  const trial = read("app/signup/page.tsx");
  for (const [label, src] of [
    ["homepage", home],
    ["sign-up", trial],
  ]) {
    assert.match(src, /Completely free/, `${label} must say it is completely free`);
  }
  assert.match(home, /Create a free account/);
  const banned = [
    /£4\.99/,
    /\$4\.99/,
    /£3\.19/,
    /Join the waitlist/i,
    /Tell me when it'?s out/i,
    /Thirty days free/i,
    /Free for 30 days/i,
    /30-day trial/i,
    /Get early access/i,
    /Free while we test/i,
    /\|\| "Trial"/,
  ];
  const scanned = sourceFiles().filter((f) => /\.(tsx|ts|js|jsx)$/.test(f));
  const hits = [];
  for (const file of scanned) {
    const text = readFileSync(file, "utf8");
    for (const re of banned) {
      if (re.test(text)) hits.push(`${file.replace(ROOT, "")}  ${re}`);
    }
  }
  assert.deepEqual(hits, [], `leftover paid/waitlist copy:\n${hits.join("\n")}`);
});

test("payments stay off", () => {
  for (const rel of ["app/api/stripe/checkout/route.ts", "app/api/stripe/webhook/route.ts"]) {
    const src = read(rel);
    assert.match(src, /Payments are switched off/);
    assert.match(src, /status:\s*503/);
  }
});

test("old trial links land on the free sign-up page", () => {
  const cfg = read("next.config.js");
  assert.match(cfg, /source:\s*['"]\/trial['"]/);
  assert.match(cfg, /destination:\s*['"]\/signup['"]/);
});

test("scan uses the real OpenAI URL, a tester-sized cap, and only counts working scans", () => {
  const src = read("app/api/scan/route.ts");
  assert.match(src, /https:\/\/api\.openai\.com\/v1\/chat\/completions/);
  assert.doesNotMatch(src, /fetch\(["']https:\/\/openai\.com\/v1/);
  const cap = src.match(/DAILY_SCAN_LIMIT\s*=\s*(\d+)/);
  assert.ok(cap, "DAILY_SCAN_LIMIT is set");
  assert.ok(Number(cap[1]) >= 50, `scan cap should be at least 50 while we test, got ${cap[1]}`);
  const failIdx = src.indexOf("if (!result)");
  const countIdx = src.lastIndexOf("scan_count_today: usedToday + 1");
  assert.ok(failIdx > 0 && countIdx > failIdx, "a failed scan must not burn a credit");
});

test("calories come from tables, not from a guessed number", () => {
  const src = read("lib/nutrition-lookup.ts");
  assert.match(src, /estimate:\s*true/);
  assert.match(src, /will not invent calories/i);
  assert.match(src, /matchLocalFood/);
});

test("West African dishes testers will photograph are in the catalog with calories", () => {
  const src = read("lib/foods.ts");
  const foods = [];
  const re = /name:\s*'([^']+)'[\s\S]*?kcal:\s*(\d+)/g;
  let m;
  while ((m = re.exec(src))) {
    foods.push({ name: m[1], kcal: Number(m[2]) });
  }
  assert.ok(foods.length >= 40, `catalog too small (${foods.length})`);
  const blob = foods.map((f) => f.name.toLowerCase()).join("\n");
  for (const dish of ["akara", "jollof", "egusi", "moi moi", "suya", "pounded yam", "plantain"]) {
    assert.ok(blob.includes(dish), `catalog missing ${dish}`);
  }
  for (const f of foods) {
    assert.ok(Number.isFinite(f.kcal) && f.kcal >= 0, `${f.name} has a bad calorie value`);
  }
  const withCalories = foods.filter((f) => f.kcal > 0);
  assert.ok(withCalories.length >= 40, "catalog should have real dishes with calories");

  function norm(s) {
    return s
      .toLowerCase()
      .replace(/\(.*?\)/g, " ")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }
  function match(name) {
    const n = norm(name);
    let best = null;
    let bestLen = 0;
    for (const f of foods) {
      const nm = norm(f.name);
      if (!nm) continue;
      const exact = n === nm;
      const contains = nm.length >= 4 && (n.includes(nm) || nm.includes(n));
      if ((exact || contains) && nm.length > bestLen) {
        best = f;
        bestLen = nm.length;
      }
    }
    return best;
  }

  assert.match(match("akara").name, /akara/i);
  assert.match(match("puff puff").name, /puff puff/i);
  assert.notEqual(match("akara").name, match("puff puff").name);
  assert.match(match("egusi").name, /egusi/i);
  assert.match(match("jollof rice").name, /jollof/i);
  assert.match(match("suya").name, /suya/i);
  assert.equal(match("definitely not a real dish xyzzy"), null);
});

test("required files for a v1 tester session exist", () => {
  for (const rel of [
    "app/page.tsx",
    "app/signup/page.tsx",
    "app/login/page.tsx",
    "app/dashboard/page.tsx",
    "app/api/scan/route.ts",
    "public/manifest.json",
    "public/sw.js",
  ]) {
    assert.ok(read(rel).length > 20, `${rel} is empty`);
  }
});

test("days, meals and statements can be shared, and the link has a preview picture", () => {
  for (const rel of ["app/dashboard/page.tsx", "components/PhotoScanner.tsx", "app/statements/page.tsx"]) {
    assert.match(read(rel), /<ShareSheet/, `${rel} has no share option`);
  }
  assert.match(read("app/layout.tsx"), /\/og\.png/);
  assert.ok(statSync(join(ROOT, "public/og.png")).size > 1000, "link preview picture is missing");
});

test("share cards are drawn on the device, never uploaded", () => {
  const src = read("lib/shareCard.ts") + read("components/ShareSheet.tsx");
  assert.doesNotMatch(src, /fetch\(|XMLHttpRequest|sendBeacon/);
});

test("Community shows the username, and only one place decides the public name", () => {
  for (const rel of ["app/api/community/route.ts", "app/api/community/replies/route.ts"]) {
    assert.match(read(rel), /author_name = await publicName\(/, `${rel} must use publicName`);
  }
  assert.match(read("sql/2026-12-31-usernames.sql"), /unique index[\s\S]*username/);
});

test("the session id never goes into a web address, an email link or page storage", () => {
  const hits = [];
  for (const file of sourceFiles()) {
    if (!/\.(tsx?|jsx?)$/.test(file)) continue;
    const text = readFileSync(file, "utf8");
    if (/[?&]session_?id=\$\{/i.test(text) || /setItem\(["'](sessionId|trimtrack_session_id)/.test(text)) {
      hits.push(file.replace(ROOT, ""));
    }
  }
  assert.deepEqual(hits, []);
});

test("the privacy policy names every AI company the scanner uses", () => {
  const scan = read("app/api/scan/route.ts");
  const policy = read("app/privacy/page.tsx");
  if (/api\.anthropic\.com/.test(scan)) assert.match(policy, /<Strong>Anthropic<\/Strong>/);
  if (/api\.openai\.com/.test(scan)) assert.match(policy, /<Strong>OpenAI<\/Strong>/);
});

test("API routes never reuse a remembered database answer", () => {
  // Next 14 caches fetch GETs, Supabase reads included, even in force-dynamic
  // routes. That let a used confirmation link sign someone in again.
  const missing = walk(join(ROOT, "app/api"))
    .filter((f) => f.endsWith("route.ts"))
    .filter((f) => /createClient|@\/lib\//.test(readFileSync(f, "utf8")))
    .filter((f) => !/fetchCache = "force-no-store"/.test(readFileSync(f, "utf8")))
    .map((f) => f.replace(ROOT, ""));
  assert.deepEqual(missing, []);
});

test("every Community route checks the account is real", () => {
  for (const r of ["", "/replies", "/cheer", "/block", "/report"]) {
    const src = read(`app/api/community${r}/route.ts`);
    const handlers = (src.match(/export async function (GET|POST|DELETE)/g) || []).length;
    const checks = (src.match(/await sessionExists\(/g) || []).length;
    assert.equal(checks, handlers, `community${r}: ${handlers} handlers, ${checks} checks`);
  }
});

test("calorie and body limits are enforced on the server", () => {
  const api = read("app/api/profile/route.ts");
  assert.match(api, /bodyProblem\(/);
  assert.match(api, /minDailyGoal\(/);
  assert.match(api, /await sessionExists\(/);
  const limits = read("lib/calorieSafety.ts");
  assert.match(limits, /"male" \? 1500 : 1200/);
  assert.match(limits, /MIN_HEALTHY_BMI = 18\.5/);
});

test("the homepage only shows foods and features the app has", () => {
  const home = read("app/page.tsx");
  const foods = read("lib/foods.ts");
  const block = home.slice(home.indexOf("const SEARCH_RESULTS"), home.indexOf("const CHAT"));
  const rows = [...block.matchAll(/name: "([^"]+)", kcal: (\d+)/g)];
  assert.equal(rows.length, 4);
  for (const [, name, kcal] of rows) {
    const line = foods.split("\n").find((l) => l.includes(`'${name}'`));
    assert.ok(line && new RegExp(`kcal: ${kcal}\\b`).test(line), `${name} ${kcal} is not in the food list`);
  }
  assert.doesNotMatch(home, /Tap any number|actual week|on Android/);
  assert.doesNotMatch(read("components/PhotoScanner.tsx"), /Trained on/);
});

test("members can delete their account on the website, and names are safe in emails", () => {
  assert.match(read("app/profile/page.tsx"), /<DeleteAccount/);
  const del = read("app/api/account/route.ts");
  for (const t of ["blocked_members", "community_reports", "whatsapp_users"]) assert.match(del, new RegExp(t));
  for (const r of ["app/api/trial/route.ts", "app/api/trial/resend/route.ts"]) assert.match(read(r), /Hi \$\{escapeHtml\(/);
  assert.match(read("app/api/trial/route.ts"), /checkRateLimit\("signup-ip"/);
});

test("health data is only used after a clear, recorded yes", () => {
  const trial = read("app/signup/page.tsx");
  assert.match(trial, /<HealthConsent/);
  assert.match(trial, /\[agreed, setAgreed\] = useState\(false\)/, "the box must start unticked");
  assert.match(read("app/api/trial/route.ts"), /health_consent_at/);
  assert.match(read("app/dashboard/page.tsx"), /healthConsent === false/);
  const policy = read("app/privacy/page.tsx");
  for (const re of [/Our legal basis/, /9\(2\)\(a\)/, /withdraw your consent/, /Where your data goes/]) assert.match(policy, re);
});

test("pages use the user's own calendar day, not UTC", () => {
  for (const rel of ["lib/api-client.ts", "app/statements/page.tsx", "app/coach/page.tsx"]) {
    assert.match(read(rel), /localDate\(/);
    assert.doesNotMatch(read(rel), /toISOString\(\)\.split/);
  }
});

test("the light set-up page sets its own dark text", () => {
  // The site-wide text colour is white. Inputs and buttons inherit it, which
  // made everything typed here invisible.
  assert.match(read("app/onboarding/page.tsx"), /bg-\[#f6fbf8\] text-gray-900"/);
});

test("one company is named everywhere, and consent names the same one", () => {
  const name = read("lib/company.ts").match(/name: "([^"]+)"/)[1];
  assert.ok(read("lib/consent.ts").includes(`I agree that ${name},`), "consent text names a different company");
  for (const rel of ["app/page.tsx", "app/privacy/page.tsx", "app/terms/page.tsx", "app/support/page.tsx"]) {
    assert.match(read(rel), /COMPANY\.name/);
    assert.doesNotMatch(read(rel), /Rainclean|16751715|Ashwood/, `${rel} still has the old company typed in`);
  }
});
