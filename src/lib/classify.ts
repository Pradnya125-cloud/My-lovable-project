export type ResultStatus = "normal" | "borderline" | "attention";

export interface ParsedRange {
  low: number | null;
  high: number | null;
}

/** How far outside a limit (as a fraction of that limit) still counts as borderline. */
export const BORDERLINE_MARGIN = 0.1;

function num(s: string): number | null {
  const n = Number.parseFloat(s.replace(/,/g, ""));
  return Number.isFinite(n) ? n : null;
}

/** Parses ranges as printed on lab reports: "13.5 - 17.5", "< 200", "up to 5.7", ">= 40". */
export function parseRange(range: string | null | undefined): ParsedRange | null {
  if (!range) return null;
  const r = range.trim().toLowerCase();
  const between = r.match(/(-?\d[\d,]*\.?\d*)\s*(?:-|–|—|to)\s*(-?\d[\d,]*\.?\d*)/);
  if (between?.[1] && between[2]) {
    const low = num(between[1]);
    const high = num(between[2]);
    if (low !== null && high !== null) return { low: Math.min(low, high), high: Math.max(low, high) };
  }
  const upper = r.match(/(?:<=?|≤|up to|less than|below)\s*(-?\d[\d,]*\.?\d*)/);
  if (upper?.[1]) {
    const high = num(upper[1]);
    if (high !== null) return { low: null, high };
  }
  const lower = r.match(/(?:>=?|≥|more than|greater than|above|over)\s*(-?\d[\d,]*\.?\d*)/);
  if (lower?.[1]) {
    const low = num(lower[1]);
    if (low !== null) return { low, high: null };
  }
  return null;
}

/**
 * Inside the range: normal. Outside by up to 10% of the limit: borderline.
 * Further outside: needs attention. Returns null when value or range can't be read.
 */
export function classifyValue(value: string | null | undefined, range: string | null | undefined): ResultStatus | null {
  if (!value) return null;
  const v = num(value);
  const parsed = parseRange(range);
  if (v === null || !parsed) return null;
  const { low, high } = parsed;
  if (high !== null && v > high) {
    const margin = Math.abs(high) * BORDERLINE_MARGIN;
    return v - high <= margin ? "borderline" : "attention";
  }
  if (low !== null && v < low) {
    const margin = Math.abs(low) * BORDERLINE_MARGIN;
    return low - v <= margin ? "borderline" : "attention";
  }
  return "normal";
}
