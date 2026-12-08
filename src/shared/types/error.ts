/** Exactly the same shape as the Rust `AppError` (src-tauri/src/error.rs). */
export type AppErrorKind =
  | "io"
  | "invalidPath"
  | "outsideWorkspace"
  | "notFound"
  | "invalidInput"
  | "conflict"
  | "git"
  | "unsupported"
  | "internal"
  | "unknown";

export type AppError = {
  kind: AppErrorKind;
  message: string;
};
