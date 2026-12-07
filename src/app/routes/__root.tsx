import { lazy, Suspense } from "react";
import { createRootRoute, Outlet } from "@tanstack/react-router";
import { useAccentColor } from "@/features/preferences";
import { Theme } from "@/shared/ui";

// Devtools are loaded only in development so they never ship in the production bundle.
const RouterDevtools = import.meta.env.DEV
  ? lazy(() =>
      import("@tanstack/react-router-devtools").then((module) => ({
        default: module.TanStackRouterDevtools,
      })),
    )
  : () => null;

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  const accentColor = useAccentColor();

  return (
    <Theme accentColor={accentColor}>
      <Outlet />
      <Suspense>
        <RouterDevtools position="bottom-right" />
      </Suspense>
    </Theme>
  );
}
