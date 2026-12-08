import { describe, expect, it } from "vitest";
import { diffBaseFor } from "./diffBase";

describe("diffBaseFor", () => {
  it("compares with the committed text, including the empty text of a new file", () => {
    expect(diffBaseFor({ kind: "text", text: "a\n" })).toEqual({ original: "a\n", notice: null });
    expect(diffBaseFor({ kind: "text", text: "" })).toEqual({ original: "", notice: null });
  });

  it("shows no diff and no notice outside a git repository", () => {
    expect(diffBaseFor({ kind: "none" })).toEqual({ original: null, notice: null });
  });

  it("explains why a diff is missing", () => {
    expect(diffBaseFor({ kind: "binary" }).notice).toMatch(/not a text file/);
    expect(diffBaseFor({ kind: "tooLarge" }).notice).toMatch(/too large/);
    expect(diffBaseFor({ kind: "error", message: "boom" })).toEqual({
      original: null,
      notice: "Changes could not be loaded: boom",
    });
  });
});
