import { CircleAlert, Info, X } from "lucide-react";
import {
  Text,
  UNSTABLE_Toast as Toast,
  UNSTABLE_ToastContent as ToastContent,
  UNSTABLE_ToastRegion as ToastRegion,
} from "react-aria-components";
import { cn } from "@/shared/lib";
import { Button } from "@/shared/ui/primitives";
import { toastQueue, type ToastContent as ToastData } from "./toast";

/** Renders the app's toasts in the bottom-right corner. Mount it once, inside `Theme`. */
export function Toaster() {
  return (
    <ToastRegion<ToastData>
      queue={toastQueue}
      aria-label="Notifications"
      className="fixed right-4 bottom-4 z-[100] flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2 outline-hidden"
    >
      {({ toast }) => (
        <Toast
          toast={toast}
          className={cn(
            "flex items-start gap-2.5 overflow-hidden rounded-lg bg-popover p-3 text-sm text-popover-foreground shadow-md ring-1 outline-hidden focus-visible:ring-2 focus-visible:ring-ring",
            toast.content.tone === "error" ? "ring-destructive/40" : "ring-foreground/10",
          )}
        >
          {toast.content.tone === "error" ? (
            <CircleAlert aria-hidden className="mt-0.5 size-4 shrink-0 text-destructive" />
          ) : (
            <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          )}
          <ToastContent className="min-w-0 flex-1">
            <Text slot="title" className="line-clamp-6 block [overflow-wrap:anywhere]">
              {toast.content.message}
            </Text>
          </ToastContent>
          <Button slot="close" variant="ghost" size="icon-xs" aria-label="Close notification">
            <X aria-hidden />
          </Button>
        </Toast>
      )}
    </ToastRegion>
  );
}
