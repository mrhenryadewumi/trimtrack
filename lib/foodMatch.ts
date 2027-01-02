// Matches the name the camera gives to a row in our food list.
// Only the same food counts. A loose match is worse than none: "coffee with
// milk" used to become "Milk", and "water" could become "Watermelon".

type Named = { name: string };

const ALIASES: Record<string, string> = {
  "moin moin": "moi moi",
  akamu: "pap",
  egusi: "egusi soup",
  jollof: "jollof rice",
  "french fries": "fries",
  yogurt: "greek yoghurt",
  "greek yogurt": "greek yoghurt",
  "black tea with milk": "tea with milk",
  "milk tea": "tea with milk",
  "white coffee": "coffee with milk",
  "milky coffee": "coffee with milk",
  coke: "coca cola",
  sushi: "sushi rolls",
  lasagna: "lasagne",
  "mac and cheese": "macaroni cheese",
  "baked potato": "jacket potato",
  donut: "doughnut",
  taco: "tacos",
  oatmeal: "porridge",
  "potato chips": "crisps",
  "pita bread": "pitta bread",
  "chili con carne": "chilli con carne",
  "shepherd s pie": "shepherds pie",
  naan: "naan bread",
  smoothie: "fruit smoothie",
};

export function norm(s: string) {
  return s
    .toLowerCase()
    .replace(/\(.*?\)/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function matchFood<T extends Named>(name: string, foods: T[]): T | null {
  const raw = name.trim().toLowerCase();
  if (!raw) return null;
  const exact = foods.find((f) => f.name.toLowerCase() === raw);
  if (exact) return exact;
  const n = norm(name);
  if (!n) return null;
  const wanted = ALIASES[n] || n;
  const whole = foods.find((f) => norm(f.name) === wanted);
  if (whole) return whole;
  // "Pap / Ogi (1 bowl)" answers to "pap" and to "ogi".
  return (
    foods.find((f) => f.name.includes("/") && f.name.split("/").some((p) => norm(p) === wanted)) ||
    null
  );
}
