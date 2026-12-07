/** Rust tarafındaki `AppError` ile birebir aynı şekil (src-tauri/src/error.rs). */
export type AppErrorKind = "io" | "invalidPath" | "outsideWorkspace" | "notFound" | "internal" | "unknown";

export type AppError = {
  kind: AppErrorKind;
  message: string;
};
