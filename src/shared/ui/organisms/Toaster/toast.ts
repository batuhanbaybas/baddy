import { UNSTABLE_ToastQueue as ToastQueue } from "react-aria-components";

export type ToastContent = { message: string; tone: "error" | "info" };

/** How long an error stays on screen; long enough to read, and it can be closed earlier. */
const ERROR_TIMEOUT_MS = 8000;
const INFO_TIMEOUT_MS = 4000;

/** The app's one toast queue; `Toaster` (rendered once at the root) shows it. */
export const toastQueue = new ToastQueue<ToastContent>({ maxVisibleToasts: 3 });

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
    show({ message, tone: "error" }, ERROR_TIMEOUT_MS);
  },
  info: (message: string) => {
    show({ message, tone: "info" }, INFO_TIMEOUT_MS);
  },
};
