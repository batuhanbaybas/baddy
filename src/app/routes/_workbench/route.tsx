import { useEffect } from "react";
import { createFileRoute, Outlet, useNavigate, useParams } from "@tanstack/react-router";
import { AgentInput, loadAgentCatalog, useAppendToAgentDraft } from "@/features/agent";
import { FeedbackBar, useFeedbackPrompt } from "@/features/export";
import { AppearanceMenu } from "@/features/preferences";
import { useActiveWorkspaceId, useOpenNewWorkspace, WorkspaceSidebar, WorkspacesPanel } from "@/features/workspace";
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
  const activeWorkspaceId = useActiveWorkspaceId();
  // Set only while a file route (`/w/$workspaceId/files/$`) is open.
  const appendToAgentDraft = useAppendToAgentDraft();
  const feedback = useFeedbackPrompt(activeWorkspaceId);
  useHotkey(shortcuts.addFeedbackToMessage.key, () => {
    if (feedback.prompt !== "") appendToAgentDraft(feedback.prompt);
  });
  const { workspaceId: fileWorkspaceId, _splat: currentFilePath = null } = useParams({ strict: false });

  // An open file belongs to one workspace: switching or deleting that workspace closes it.
  useEffect(() => {
    if (fileWorkspaceId !== undefined && fileWorkspaceId !== activeWorkspaceId) void navigate({ to: "/" });
  }, [fileWorkspaceId, activeWorkspaceId, navigate]);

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
      mainFooter={
        <div className="flex flex-col gap-2">
          <FeedbackBar
            workspaceId={activeWorkspaceId}
            onAddToMessage={appendToAgentDraft}
            addKeyShortcuts="Meta+Shift+E Control+Shift+E"
          />
          <AgentInput catalog={agentCatalog} />
        </div>
      }
      secondarySidebar={
        <WorkspaceSidebar
          currentFilePath={fileWorkspaceId === activeWorkspaceId ? currentFilePath : null}
          onOpenFile={(path) => {
            if (activeWorkspaceId === null) return;
            void navigate({ to: "/w/$workspaceId/files/$", params: { workspaceId: activeWorkspaceId, _splat: path } });
          }}
        />
      }
    />
  );
}
