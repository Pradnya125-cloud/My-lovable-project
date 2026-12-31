import { describe, expect, it } from "vitest";
import { classifyValue, parseRange } from "@/lib/classify";

describe("classifyValue", () => {
  it("inside the lab's range is normal", () => {
    expect(classifyValue("14.2", "13.5 - 17.5")).toBe("normal");
  });
  it("slightly outside (within 10% of the limit) is borderline", () => {
    expect(classifyValue("6.1", "4.0 - 5.6")).toBe("borderline");
    expect(classifyValue("12.5", "13.5 - 17.5")).toBe("borderline");
  });
  it("clearly outside is needs attention", () => {
    expect(classifyValue("260", "< 200")).toBe("attention");
    expect(classifyValue("30", ">= 40")).toBe("attention");
  });
  it("returns null when it cannot read the value or range", () => {
    expect(classifyValue("Negative", "Negative")).toBeNull();
    expect(parseRange("see note")).toBeNull();
  });
});
