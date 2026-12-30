import { describe, expect, it } from "vitest";
import { diffBaseFor } from "./diffBase";

describe("diffBaseFor", () => {
  it("compares with the committed text, including the empty text of a new file", () => {
    expect(diffBaseFor({ kind: "text", text: "a\n" })).toEqual({ original: "a\n", notice: null, isLocalOnly: false });
    expect(diffBaseFor({ kind: "text", text: "" })).toEqual({ original: "", notice: null, isLocalOnly: false });
  });

  it("shows no diff and no notice outside a git repository", () => {
    expect(diffBaseFor({ kind: "none" })).toEqual({ original: null, notice: null, isLocalOnly: false });
  });

  it("explains why a diff is missing", () => {
    expect(diffBaseFor({ kind: "binary" }).notice).toMatch(/not a text file/);
    expect(diffBaseFor({ kind: "tooLarge" }).notice).toMatch(/too large/);
    expect(diffBaseFor({ kind: "error", message: "boom" })).toEqual({
      original: null,
      notice: "Changes could not be loaded: boom",
      isLocalOnly: false,
    });
  });

  it("marks an ignored file as local only, still showing every line as added", () => {
    const base = diffBaseFor({ kind: "ignored" });
    expect(base).toMatchObject({ original: "", isLocalOnly: true });
    expect(base.notice).toMatch(/not committed or pushed/);
  });
});
