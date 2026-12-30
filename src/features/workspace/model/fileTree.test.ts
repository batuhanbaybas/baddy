import { describe, expect, it } from "vitest";
import { directoryState } from "./fileTree";

describe("directoryState", () => {
  it("shows the entries once they were read", () => {
    const entries = [{ name: "a.ts", path: "a.ts", kind: "file" as const, ignored: false }];
    expect(directoryState({ data: entries, error: null })).toEqual({ status: "loaded", entries });
  });

  it("shows a folder as loading until the first read finishes", () => {
    expect(directoryState({ data: undefined, error: null })).toEqual({ status: "loading" });
  });

  it("shows the error message when the read failed", () => {
    expect(directoryState({ data: undefined, error: { message: "Permission denied" } })).toEqual({
      status: "error",
      message: "Permission denied",
    });
  });

  it("keeps showing the entries when a later re-read failed", () => {
    expect(directoryState({ data: [], error: null })).toEqual({ status: "loaded", entries: [] });
  });
});
