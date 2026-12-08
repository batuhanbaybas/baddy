import type { AppError, AppErrorKind } from "@/shared/types";

const knownKinds = [
  "io",
  "invalidPath",
  "outsideWorkspace",
  "notFound",
  "invalidInput",
  "conflict",
  "git",
  "unsupported",
  "internal",
  "unknown",
] as const satisfies readonly AppErrorKind[];

function isAppErrorKind(value: unknown): value is AppErrorKind {
  return typeof value === "string" && (knownKinds as readonly string[]).includes(value);
}

export function isAppError(value: unknown): value is AppError {
  if (typeof value !== "object" || value === null) return false;
  if (!("kind" in value) || !("message" in value)) return false;
  return isAppErrorKind(value.kind) && typeof value.message === "string";
}

/** Normalizes an unknown error from Tauri or anywhere else into an `AppError`. */
export function toAppError(error: unknown): AppError {
  if (isAppError(error)) return error;
  if (error instanceof Error) return { kind: "unknown", message: error.message };
  if (typeof error === "string") return { kind: "unknown", message: error };
  return { kind: "unknown", message: "An unknown error occurred" };
}
