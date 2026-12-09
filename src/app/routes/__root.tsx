import { lazy, Suspense } from "react";
import type { QueryClient } from "@tanstack/react-query";
import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import { useAccentColor, useColorSchemePreference, useEditorFontSize } from "@/features/preferences";
import { useColorScheme } from "@/shared/hooks";
import { Theme, Toaster } from "@/shared/ui";

// Devtools are loaded only in development so they never ship in the production bundle.
const RouterDevtools = import.meta.env.DEV
  ? lazy(() =>
      import("@tanstack/react-router-devtools").then((module) => ({
        default: module.TanStackRouterDevtools,
      })),
    )
  : () => null;

const QueryDevtools = import.meta.env.DEV
  ? lazy(() =>
      import("@tanstack/react-query-devtools").then((module) => ({
        default: module.ReactQueryDevtools,
      })),
    )
  : () => null;

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  component: RootLayout,
});

function RootLayout() {
  const accentColor = useAccentColor();
  const editorFontSize = useEditorFontSize();
  useColorScheme(useColorSchemePreference());

  return (
    <Theme accentColor={accentColor} editorFontSize={editorFontSize}>
      <Outlet />
      <Toaster />
      <Suspense>
        <RouterDevtools position="bottom-right" />
        <QueryDevtools buttonPosition="bottom-left" />
      </Suspense>
    </Theme>
  );
}
