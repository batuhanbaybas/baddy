import { useEffect, useEffectEvent } from "react";
import { isApplePlatform, matchesShortcut } from "@/shared/lib";

/**
 * Runs `handler` when the window receives a key press matching `shortcut` (CodeMirror notation from
 * src/app/shortcuts.ts, e.g. "Mod-Shift-n"). The latest handler is always used without re-subscribing.
 */
export function useHotkey(shortcut: string, handler: () => void): void {
  const onMatch = useEffectEvent(handler);

  useEffect(() => {
    const isApple = isApplePlatform(navigator.userAgent);
    function handleKeyDown(event: KeyboardEvent) {
      if (event.repeat || !matchesShortcut(shortcut, event, isApple)) return;
      event.preventDefault();
      onMatch();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [shortcut]);
}
