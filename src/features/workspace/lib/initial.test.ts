import { describe, expect, it } from "vitest";
import { initialOf } from "./initial";

describe("initialOf", () => {
  it("takes the first letter in upper case", () => {
    expect(initialOf("landing-page")).toBe("L");
    expect(initialOf("  izmir")).toBe("I");
    expect(initialOf("çalışma")).toBe("Ç");
  });

  it("skips symbols and falls back to a question mark", () => {
    expect(initialOf("_x")).toBe("X");
    expect(initialOf("42 things")).toBe("4");
    expect(initialOf("---")).toBe("?");
    expect(initialOf("")).toBe("?");
  });
});
