import type { ResultStatus } from "./classify";

export const STATUS_META: Record<ResultStatus, { label: string; short: string }> = {
  normal: { label: "Normal", short: "Normal" },
  borderline: { label: "Borderline", short: "Monitor" },
  attention: { label: "Needs attention", short: "Attention" },
};

export const RECOMMENDATION_GROUPS = [
  { key: "food", label: "Food & Nutrition" },
  { key: "hydration", label: "Hydration" },
  { key: "activity", label: "Physical Activity" },
  { key: "sleep", label: "Sleep & Lifestyle" },
] as const;

export type RecommendationKey = (typeof RECOMMENDATION_GROUPS)[number]["key"];
export type Recommendations = Partial<Record<RecommendationKey, string[]>>;

export function asStatus(s: string): ResultStatus {
  return s === "borderline" || s === "attention" ? s : "normal";
}

export function asRecommendations(v: unknown): Recommendations {
  if (!v || typeof v !== "object") return {};
  const out: Recommendations = {};
  for (const g of RECOMMENDATION_GROUPS) {
    const list = (v as Record<string, unknown>)[g.key];
    if (Array.isArray(list)) out[g.key] = list.filter((x): x is string => typeof x === "string");
  }
  return out;
}

export const DISCLAIMER =
  "AI Lab Report Explainer provides educational information only. It does not constitute medical advice or diagnosis and should not replace consultation with a qualified healthcare professional.";
