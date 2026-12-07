import { describe, expect, it } from "vitest";
import { isAppError, toAppError } from "./error";

describe("toAppError", () => {
  it("geçerli AppError'ı olduğu gibi döner", () => {
    const err = { kind: "notFound", message: "yok" };
    expect(toAppError(err)).toEqual(err);
  });

  it("Error nesnesini unknown türüne çevirir", () => {
    expect(toAppError(new Error("patladı"))).toEqual({ kind: "unknown", message: "patladı" });
  });

  it("string hatayı sarar", () => {
    expect(toAppError("metin")).toEqual({ kind: "unknown", message: "metin" });
  });

  it("tanımsız kind'ı AppError saymaz", () => {
    expect(isAppError({ kind: "uydurma", message: "x" })).toBe(false);
  });
});
