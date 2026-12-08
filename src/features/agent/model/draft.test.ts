import { describe, expect, it } from "vitest";
import { appendText } from "./draft";

describe("appendText", () => {
  it("starts an empty draft with the text", () => {
    expect(appendText("", "  feedback\n")).toBe("feedback");
    expect(appendText("  \n", "feedback")).toBe("feedback");
  });

  it("adds the text after a blank line", () => {
    expect(appendText("Please also:\n", "feedback")).toBe("Please also:\n\nfeedback");
  });

  it("ignores empty text and text that is already in the draft", () => {
    expect(appendText("draft", "  ")).toBe("draft");
    expect(appendText("Intro\n\nfeedback\n\nMore", "feedback\n")).toBe("Intro\n\nfeedback\n\nMore");
  });
});
