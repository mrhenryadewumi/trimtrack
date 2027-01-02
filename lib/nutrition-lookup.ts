import { FOODS } from "@/lib/foods";
import { matchFood } from "@/lib/foodMatch";

export type ScanGuess = {
  meal_name: string
  servings?: unknown
  several_foods?: unknown
  kcal?: unknown
  protein?: unknown
  carbs?: unknown
  fat?: unknown
  notes?: unknown
};

export type ResolvedNutrition = {
  meal_name: string
  kcal: number
  protein: number
  carbs: number
  fat: number
  source: string
  /** The number was estimated from the photo, not taken from our list. */
  ai_estimate: boolean
  /** No usable number, so the meal cannot be added. */
  estimate: boolean
};

function amount(v: unknown, max: number): number | null {
  const n = typeof v === "string" ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= max ? n : null;
}

/** How many of the list's portions are on the plate, in quarters. */
function portions(v: unknown) {
  const n = amount(v, 100);
  if (!n) return 1;
  return Math.min(10, Math.max(0.25, Math.round(n * 4) / 4));
}

/**
 * One food that is in our list: use the list, times the portions in the photo.
 * Anything else, or a plate with several foods: use the estimate for what is
 * in the photo, and say that it is an estimate.
 */
export function resolveScanNutrition(guess: ScanGuess): ResolvedNutrition {
  const name = String(guess.meal_name).slice(0, 120);
  const local = guess.several_foods === true ? null : matchFood(name, FOODS);
  if (local) {
    const x = portions(guess.servings);
    const one = (v: number) => Math.round(v * x);
    return {
      meal_name: x === 1 ? local.name : `${local.name} x ${x}`,
      kcal: one(local.kcal),
      protein: one(local.protein),
      carbs: one(local.carbs),
      fat: one(local.fat),
      source: "From the TrimTrack food list, for a typical portion. Yours may differ.",
      ai_estimate: false,
      estimate: false,
    };
  }

  const kcal = amount(guess.kcal, 5000);
  if (kcal !== null) {
    return {
      meal_name: name,
      kcal: Math.round(kcal),
      protein: Math.round(amount(guess.protein, 500) ?? 0),
      carbs: Math.round(amount(guess.carbs, 1000) ?? 0),
      fat: Math.round(amount(guess.fat, 500) ?? 0),
      source: "Estimated from your photo. Sugar, oil and sauces can be hard to see.",
      ai_estimate: true,
      estimate: false,
    };
  }

  return {
    meal_name: name,
    kcal: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
    source: "We could not work out the calories. Search the food list instead.",
    ai_estimate: false,
    estimate: true,
  };
}
