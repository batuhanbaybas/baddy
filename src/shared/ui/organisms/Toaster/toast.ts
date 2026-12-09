import { UNSTABLE_ToastQueue as ToastQueue } from "react-aria-components";

export type ToastContent = { message: string; tone: "error" | "info" };

/** How long an error stays on screen; long enough to read, and it can be closed earlier. */
const ERROR_TIMEOUT_MS = 8000;
const INFO_TIMEOUT_MS = 4000;

/** The app's one toast queue; `Toaster` (rendered once at the root) shows it. */
export const toastQueue = new ToastQueue<ToastContent>({ maxVisibleToasts: 3 });

const MAX_MESSAGE_LENGTH = 240;

/** One short paragraph for a toast: whitespace collapsed (stack traces and logs become one line), cut with "…". */
export function toastMessage(message: string): string {
  const oneLine = message.replace(/\s+/g, " ").trim();
  return oneLine.length > MAX_MESSAGE_LENGTH ? `${oneLine.slice(0, MAX_MESSAGE_LENGTH).trimEnd()}…` : oneLine;
}

function show(content: ToastContent, timeout: number): void {
  // The same message is never stacked twice (a failing query re-reports the same error).
  const isShown = toastQueue.visibleToasts.some(
    (toast) => toast.content.message === content.message && toast.content.tone === content.tone,
  );
  if (!isShown) toastQueue.add(content, { timeout });
}

/** Shows a short message that goes away by itself. Call it from event handlers and effects, not while rendering. */
export const toast = {
  error: (message: string) => {
    show({ message: toastMessage(message), tone: "error" }, ERROR_TIMEOUT_MS);
  },
  info: (message: string) => {
    show({ message: toastMessage(message), tone: "info" }, INFO_TIMEOUT_MS);
  },
};
