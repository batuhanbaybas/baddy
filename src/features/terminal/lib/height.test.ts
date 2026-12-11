import { describe, expect, it } from "vitest";
import { clampTerminalHeight, MIN_TERMINAL_HEIGHT } from "./height";

describe("clampTerminalHeight", () => {
  it("keeps a fitting height", () => {
    expect(clampTerminalHeight(300, 1000)).toBe(300);
  });

  it("never goes below the minimum", () => {
    expect(clampTerminalHeight(10, 1000)).toBe(MIN_TERMINAL_HEIGHT);
  });

  it("never takes more than most of the window", () => {
    expect(clampTerminalHeight(900, 1000)).toBe(700);
  });

  it("keeps the minimum in a tiny window", () => {
    expect(clampTerminalHeight(500, 100)).toBe(MIN_TERMINAL_HEIGHT);
  });
});
