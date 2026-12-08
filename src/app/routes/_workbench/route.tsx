import { createFileRoute, Outlet, useNavigate, useParams } from "@tanstack/react-router";
import { AgentInput, loadAgentCatalog } from "@/features/agent";
import { AppearanceMenu } from "@/features/preferences";
import { useOpenNewWorkspace, WorkspaceSidebar, WorkspacesPanel } from "@/features/workspace";
import { shortcuts } from "@/app/shortcuts";
import { useHotkey } from "@/shared/hooks";
import { NavMenu, SidebarLayout, WorkbenchLayout } from "@/shared/ui";

/**
 * Pathless layout route (no URL segment): the workbench stays mounted for every child route.
 * Only the center content swaps through <Outlet />; the agent input sits outside the outlet,
 * so it stays visible — and keeps its draft — when a changed file is opened.
 */
export const Route = createFileRoute("/_workbench")({
  // The agent list comes from Rust; it rarely changes, so it is not refetched on every navigation
  // (call `router.invalidate()` to refresh it, e.g. after agent detection changes).
  loader: () => loadAgentCatalog(),
  staleTime: Infinity,
  component: WorkbenchRoute,
});

function WorkbenchRoute() {
  const agentCatalog = Route.useLoaderData();
  const openNewWorkspace = useOpenNewWorkspace();
  useHotkey(shortcuts.newWorkspace.key, openNewWorkspace);
  const navigate = useNavigate();
  // Set only while a file route (`/files/$`) is open.
  const { _splat: currentFilePath = null } = useParams({ strict: false });

  return (
    <WorkbenchLayout
      primarySidebar={
        <SidebarLayout
          menu={
            // App menu: the items are still to be decided; add them here as NavMenuItem rows.
            <NavMenu label="App menu">
              <AppearanceMenu />
            </NavMenu>
          }
        >
          <WorkspacesPanel />
        </SidebarLayout>
      }
      main={<Outlet />}
      mainFooter={<AgentInput catalog={agentCatalog} />}
      secondarySidebar={
        <WorkspaceSidebar
          currentFilePath={currentFilePath}
          onOpenFile={(path) => void navigate({ to: "/files/$", params: { _splat: path } })}
        />
      }
    />
  );
}
