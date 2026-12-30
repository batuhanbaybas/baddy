import { Bot, Keyboard, ScrollText, Settings } from "lucide-react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { restoreAppState, WelcomePage } from "@/features/workspace";
import { NavMenu, NavMenuItem } from "@/shared/ui";

/** The screen the app opens on: a full-window page, outside the workbench layout. */
export const Route = createFileRoute("/welcome")({
  // The saved projects are needed here too: the app opens on this route before the workbench has loaded.
  loader: async () => {
    await restoreAppState();
  },
  component: WelcomeRoute,
});

function WelcomeRoute() {
  const navigate = useNavigate();
  return (
    <WelcomePage
      onEnter={() => {
        void navigate({ to: "/" });
      }}
      menu={
        <NavMenu label="App menu">
          <NavMenuItem
            icon={<Bot aria-hidden />}
            label="Agents"
            onPress={() => {
              void navigate({ to: "/agents" });
            }}
          />
          <NavMenuItem
            icon={<Settings aria-hidden />}
            label="Settings"
            onPress={() => {
              void navigate({ to: "/settings" });
            }}
          />
          <NavMenuItem
            icon={<ScrollText aria-hidden />}
            label="Rules"
            onPress={() => {
              void navigate({ to: "/rules" });
            }}
          />
          <NavMenuItem
            icon={<Keyboard aria-hidden />}
            label="Keyboard shortcuts"
            onPress={() => {
              void navigate({ to: "/shortcuts" });
            }}
          />
        </NavMenu>
      }
    />
  );
}
