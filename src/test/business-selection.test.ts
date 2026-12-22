import { describe, expect, it } from "vitest";
import { parseBusinessType, resolveBusinessType } from "@/lib/business-selection";

describe("business type onboarding selection", () => {
  it("preserves Salon from the create link", () => {
    expect(resolveBusinessType("salon", "shop")).toBe("salon");
  });
  it("preserves Salon after email confirmation without a query", () => {
    expect(resolveBusinessType(undefined, "salon")).toBe("salon");
  });
  it("keeps Other selectable for custom businesses", () => {
    expect(resolveBusinessType("other", "shop")).toBe("other");
  });
  it.each(["shop", "salon", "garage", "hotel", "bakery", "pharmacy", "factory", "other"])("accepts the existing %s business type", (type) => {
    expect(parseBusinessType(type)).toBe(type);
  });
  it("rejects unknown selections and defaults to Shop", () => {
    expect(parseBusinessType("unknown")).toBeUndefined();
    expect(resolveBusinessType("unknown", null)).toBe("shop");
  });
});