// Draws TrimTrack share cards on the phone itself. Nothing is uploaded:
// the picture only leaves the device when the user picks where to send it.

export const SHARE_URL = "https://www.trimtrack.fit";

type Macros = { protein: number; carbs: number; fat: number };

export type ShareCard =
  | ({ kind: "day"; eaten: number; goal: number; mealNames: string[] } & Macros)
  | ({ kind: "meal"; name: string; kcal: number; photo?: string | null } & Macros)
  | { kind: "period"; from: string; to: string; days: number; withinGoal: number; avgKcal: number };

export type ShareOptions = { showCalories: boolean; showPhoto: boolean; username?: string | null };

export const CARD_W = 1080;
export const CARD_H = 1350;

const TXT = "'Plus Jakarta Sans', system-ui, sans-serif";
const NUM = "'Space Grotesk', system-ui, sans-serif";
const INK = "#ffffff", MUT = "#a3b3aa", ACC = "#b5f23d", CARD = "#162a20", DARK = "#0a1310";
const PAD = 84;

export function shareText(card: ShareCard): string {
  if (card.kind === "meal") return `${card.name}, logged with TrimTrack. Try it free: ${SHARE_URL}`;
  if (card.kind === "period") return `My food tracking with TrimTrack. Try it free: ${SHARE_URL}`;
  return `My food today, logged with TrimTrack. Try it free: ${SHARE_URL}`;
}

function fmtDate(d: string): string {
  return new Date(d + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

async function loadFonts() {
  if (!document.fonts) return;
  const wanted = [`600 40px ${TXT}`, `800 40px ${TXT}`, `700 40px ${NUM}`].map((f) => document.fonts.load(f));
  // A slow connection must not block sharing; the system font is a fine fallback.
  await Promise.race([Promise.allSettled(wanted), new Promise((r) => setTimeout(r, 2500))]);
}

function box(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, font: string, color: string, align: CanvasTextAlign = "left") {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.fillText(s, x, y);
}

function clip(ctx: CanvasRenderingContext2D, s: string, max: number): string {
  if (ctx.measureText(s).width <= max) return s;
  let out = Array.from(s);
  while (out.length > 1 && ctx.measureText(out.join("").trimEnd() + "…").width > max) out = out.slice(0, -1);
  return out.join("").trimEnd() + "…";
}

function wrap(ctx: CanvasRenderingContext2D, s: string, max: number, maxLines: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of s.split(/\s+/).filter(Boolean)) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > max) { lines.push(line); line = word; }
    else line = next;
  }
  if (line) lines.push(line);
  const kept = lines.slice(0, maxLines);
  if (lines.length > maxLines) kept[maxLines - 1] = lines.slice(maxLines - 1).join(" ");
  return kept.map((l) => clip(ctx, l, max));
}

function macros(ctx: CanvasRenderingContext2D, m: Macros, y: number) {
  const gap = 24, w = (CARD_W - PAD * 2 - gap * 2) / 3;
  const rows: [string, number, string][] = [
    ["Protein", m.protein, "#5e9bff"], ["Carbs", m.carbs, "#f5c542"], ["Fat", m.fat, "#ff8a5e"],
  ];
  rows.forEach(([label, val, color], i) => {
    const x = PAD + i * (w + gap);
    box(ctx, x, y, w, 160, 32); ctx.fillStyle = CARD; ctx.fill();
    text(ctx, `${Math.round(val || 0)}g`, x + 32, y + 78, `700 54px ${NUM}`, color);
    text(ctx, label, x + 32, y + 126, `600 30px ${TXT}`, MUT);
  });
}

export async function renderShareCard(card: ShareCard, opts: ShareOptions): Promise<Blob> {
  await loadFonts();
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");

  const bg = ctx.createLinearGradient(0, 0, CARD_W, CARD_H);
  bg.addColorStop(0, "#173026");
  bg.addColorStop(1, DARK);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  const inner = CARD_W - PAD * 2;

  if (card.kind === "meal") {
    const img = opts.showPhoto && card.photo ? await loadImage(card.photo) : null;
    let y = 300;
    if (img && img.width && img.height) {
      const h = 640, scale = Math.max(CARD_W / img.width, h / img.height);
      const sw = CARD_W / scale, sh = h / scale;
      ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, CARD_W, h);
      y = 740;
    } else {
      text(ctx, "My meal", PAD, 170, `600 40px ${TXT}`, MUT);
    }
    ctx.font = `800 68px ${TXT}`;
    // With a photo there is room for two lines; without one, use up to four.
    const lines = wrap(ctx, card.name, inner, img ? 2 : 4);
    if (img && lines.length === 1) y += 30;
    lines.forEach((l) => { text(ctx, l, PAD, y, `800 68px ${TXT}`, INK); y += 80; });
    if (opts.showCalories) {
      y += 34;
      const n = Math.round(card.kcal).toLocaleString("en-GB");
      text(ctx, n, PAD, y + 20, `700 96px ${NUM}`, ACC);
      const nw = ctx.measureText(n).width;
      text(ctx, "kcal", PAD + nw + 20, y + 20, `600 42px ${TXT}`, MUT);
      macros(ctx, card, y + 66);
    }
  } else if (card.kind === "day") {
    text(ctx, "My food today", PAD, 170, `800 64px ${TXT}`, INK);
    text(ctx, new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }), PAD, 226, `600 36px ${TXT}`, MUT);
    let y = 330;
    if (opts.showCalories) {
      const cx = CARD_W / 2, cy = 480, r = 180;
      ctx.lineWidth = 34;
      ctx.lineCap = "round";
      ctx.strokeStyle = "rgba(181,242,61,0.12)";
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      const share = card.goal > 0 ? Math.min(1, card.eaten / card.goal) : 0;
      if (share > 0) {
        ctx.strokeStyle = ACC;
        ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * share); ctx.stroke();
      }
      text(ctx, Math.round(card.eaten).toLocaleString("en-GB"), cx, cy + 18, `700 92px ${NUM}`, INK, "center");
      text(ctx, `of ${Math.round(card.goal).toLocaleString("en-GB")} kcal`, cx, cy + 70, `600 34px ${TXT}`, MUT, "center");
      macros(ctx, card, 730);
      y = 970;
    }
    const room = opts.showCalories ? 3 : 9;
    const names = card.mealNames.length > room ? card.mealNames.slice(0, room - 1) : card.mealNames;
    names.forEach((n) => {
      ctx.fillStyle = ACC;
      ctx.beginPath(); ctx.arc(PAD + 10, y - 13, 9, 0, Math.PI * 2); ctx.fill();
      ctx.font = `600 42px ${TXT}`;
      text(ctx, clip(ctx, n, inner - 50), PAD + 46, y, `600 42px ${TXT}`, INK);
      y += opts.showCalories ? 66 : 84;
    });
    const more = card.mealNames.length - names.length;
    if (more > 0) text(ctx, `and ${more} more`, PAD + 46, y, `600 36px ${TXT}`, MUT);
  } else {
    text(ctx, "My food tracking", PAD, 170, `800 64px ${TXT}`, INK);
    text(ctx, `${fmtDate(card.from)} to ${fmtDate(card.to)}`, PAD, 226, `600 36px ${TXT}`, MUT);
    text(ctx, String(card.days), PAD, 560, `700 260px ${NUM}`, ACC);
    text(ctx, card.days === 1 ? "day tracked" : "days tracked", PAD, 640, `800 56px ${TXT}`, INK);
    const stats: [string, string][] = [[String(card.withinGoal), card.withinGoal === 1 ? "day within my goal" : "days within my goal"]];
    if (opts.showCalories) stats.push([Math.round(card.avgKcal).toLocaleString("en-GB"), "kcal a day on average"]);
    stats.forEach(([val, label], i) => {
      const y = 740 + i * 194;
      box(ctx, PAD, y, inner, 170, 36); ctx.fillStyle = CARD; ctx.fill();
      text(ctx, val, PAD + 44, y + 108, `700 72px ${NUM}`, INK);
      const vw = ctx.measureText(val).width;
      text(ctx, label, PAD + 44 + vw + 28, y + 106, `600 38px ${TXT}`, MUT);
    });
  }

  text(ctx, opts.username ? `@${opts.username}` : "TrimTrack", PAD, 1284, `800 44px ${TXT}`, INK);
  text(ctx, "trimtrack.fit", CARD_W - PAD, 1284, `800 40px ${TXT}`, ACC, "right");

  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not make the picture"))), "image/png")
  );
}
