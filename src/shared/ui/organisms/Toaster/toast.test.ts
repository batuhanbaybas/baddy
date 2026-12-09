import { describe, expect, it } from "vitest";
import { toastMessage } from "./toast";

describe("toastMessage", () => {
  it("keeps a short message as it is", () => {
    expect(toastMessage("Could not save.")).toBe("Could not save.");
  });

  it("turns a multi-line log into one line", () => {
    expect(toastMessage("Error: boom\n  at file.js:1\n\n  at main")).toBe("Error: boom at file.js:1 at main");
  });

  it("cuts a very long message", () => {
    const text = toastMessage("x".repeat(1000));
    expect(text).toHaveLength(241);
    expect(text.endsWith("…")).toBe(true);
  });
});
