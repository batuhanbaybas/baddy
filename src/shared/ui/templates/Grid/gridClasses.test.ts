import { describe, expect, it } from "vitest";
import { colSpanClasses, spanToPercent } from "./gridClasses";

describe("colSpanClasses", () => {
  it("maps a fixed span to a single class", () => {
    expect(colSpanClasses(4)).toBe("col-span-4");
  });

  it("maps responsive spans to container-query variants in breakpoint order", () => {
    expect(colSpanClasses({ base: 12, xl: 4, md: 6 })).toBe("col-span-12 @md:col-span-6 @xl:col-span-4");
  });

  it("defaults the base span to the full width", () => {
    expect(colSpanClasses({ lg: 8 })).toBe("col-span-12 @lg:col-span-8");
  });
});

describe("spanToPercent", () => {
  it("converts whole spans to their share of 12 columns", () => {
    expect(spanToPercent(3)).toBe("25%");
    expect(spanToPercent(6)).toBe("50%");
    expect(spanToPercent(12)).toBe("100%");
  });

  it("rounds fractional shares to two decimals", () => {
    expect(spanToPercent(1)).toBe("8.33%");
    expect(spanToPercent(2)).toBe("16.67%");
  });
});
