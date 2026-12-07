import { describe, expect, it } from "vitest";
import { isAppError, toAppError } from "./error";

describe("toAppError", () => {
  it("returns a valid AppError unchanged", () => {
    const err = { kind: "notFound", message: "missing" };
    expect(toAppError(err)).toEqual(err);
  });

  it("converts an Error object to the unknown kind", () => {
    expect(toAppError(new Error("boom"))).toEqual({ kind: "unknown", message: "boom" });
  });

  it("wraps a string error", () => {
    expect(toAppError("text")).toEqual({ kind: "unknown", message: "text" });
  });

  it("does not treat an unknown kind as an AppError", () => {
    expect(isAppError({ kind: "madeUp", message: "x" })).toBe(false);
  });
});
