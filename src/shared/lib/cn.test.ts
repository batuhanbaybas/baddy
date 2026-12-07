import { describe, expect, it } from "vitest";
import { cn } from "./cn";

describe("cn", () => {
  it("falsy değerleri atlayarak sınıfları birleştirir", () => {
    expect(cn("a", false, null, undefined, "", "b")).toBe("a b");
  });

  it("hiç sınıf yoksa boş string döner", () => {
    expect(cn()).toBe("");
  });
});
