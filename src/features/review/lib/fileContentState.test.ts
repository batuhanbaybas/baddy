import { describe, expect, it } from "vitest";
import type { AppError, FileContent } from "@/shared/types";
import { fileContentState } from "./fileContentState";

const content: FileContent = { kind: "text", path: "a.ts", text: "x", version: "v1" };
const failure: AppError = { kind: "notFound", message: "gone" };

describe("fileContentState", () => {
  it("is loading until both reads finished", () => {
    expect(fileContentState({ status: "pending" }, { status: "pending" })).toEqual({ status: "loading" });
    expect(fileContentState({ status: "success", data: content }, { status: "pending" })).toEqual({
      status: "loading",
    });
  });

  it("is loaded with the base once both succeeded", () => {
    expect(
      fileContentState({ status: "success", data: content }, { status: "success", data: { kind: "text", text: "w" } }),
    ).toEqual({ status: "loaded", content, base: { kind: "text", text: "w" } });
  });

  it("reports an unreadable file as an error, even before the base finished", () => {
    expect(fileContentState({ status: "error", error: failure }, { status: "pending" })).toEqual({
      status: "error",
      error: failure,
    });
  });

  it("keeps the file when only the base failed", () => {
    expect(fileContentState({ status: "success", data: content }, { status: "error", error: failure })).toEqual({
      status: "loaded",
      content,
      base: { kind: "error", message: "gone" },
    });
  });
});
