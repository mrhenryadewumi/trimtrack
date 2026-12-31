// Safety limits for goals. Used by the pages to explain, and by the server to
// enforce, so a changed page or another app can't get around them.
//
// Floors are the bottom of the usual clinical ranges for supervised weight
// loss: 1,200 kcal a day for women and 1,500 for men. 18.5 is the bottom of
// the healthy adult BMI range. 16 is the minimum age in the Terms.

export const MIN_AGE = 16;
export const MAX_AGE = 120;
export const MIN_HEALTHY_BMI = 18.5;
export const MAX_DAILY_GOAL = 6000;

export function minDailyGoal(gender: unknown): number {
  return gender === "male" ? 1500 : 1200;
}

export function bmi(weightKg: number, heightCm: number): number {
  const m = heightCm / 100;
  return weightKg / (m * m);
}

/** Lightest goal weight we accept for a height, in whole kilograms. */
export function minGoalWeight(heightCm: number): number {
  return Math.ceil(MIN_HEALTHY_BMI * (heightCm / 100) ** 2);
}

/** A message to show the member, or null when the numbers are fine. */
export function bodyProblem(p: { age?: number | null; startWeight?: number | null; goalWeight?: number | null; height?: number | null }): string | null {
  const { age, startWeight, goalWeight, height } = p;
  if (age != null && (!Number.isFinite(age) || age < MIN_AGE || age > MAX_AGE)) {
    return `TrimTrack is for people aged ${MIN_AGE} and over. Please check the age.`;
  }
  if (height != null && startWeight != null && bmi(startWeight, height) < MIN_HEALTHY_BMI) {
    return "At this height and weight, losing weight may not be safe. Please talk to a doctor before setting a weight-loss goal.";
  }
  if (height != null && goalWeight != null && goalWeight < minGoalWeight(height)) {
    return `For your height, the lowest goal we can set is ${minGoalWeight(height)} kg.`;
  }
  return null;
}
