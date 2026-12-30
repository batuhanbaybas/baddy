import { useEffect, useEffectEvent } from "react";
import { Bot, FolderOpen, Keyboard, ScrollText, Settings, TriangleAlert } from "lucide-react";
import { createFileRoute, Outlet, redirect, useNavigate, useParams, useRouter } from "@tanstack/react-router";
import {
  AgentActivity,
  AgentInput,
  agentsQueryOptions,
  ConversationDrawer,
  useAppendToAgentDraft,
  useChatsPersistence,
  useNewChat,
  useConversationExpanded,
  useToggleConversationDrawer,
} from "@/features/agent";
import { FeedbackBar, useFeedbackPrompt } from "@/features/export";
import { useReviewPersistence } from "@/features/review";
import {
  ActiveBranch,
  closeFile,
  OpenFileTabs,
  startWindow,
  takeLaunchWelcome,
  useActiveWorkspaceId,
  useCloseFile,
  useOpenFiles,
  useOpenNewWorkspace,
  releaseProject,
  useWindowProjectId,
  usePersistenceError,
  useWorkspaceFolders,
  useWorkspaceProject,
  WorkspaceSidebar,
  WorkspacesPanel,
} from "@/features/workspace";
import { TerminalPanel, TerminalToggle, useToggleTerminal } from "@/features/terminal";
import { isDesktopApp, onCloseProjectMenu } from "@/lib/tauri";
import { APP_VERSION } from "@/app/appVersion";
import { shortcuts } from "@/app/shortcuts";
import { useHotkey } from "@/shared/hooks";
import {
  InlineNotice,
  NavMenu,
  NavMenuItem,
  PaneToggleButton,
  SidebarLayout,
  useWorkbenchPanes,
  WorkbenchLayout,
} from "@/shared/ui";
import { cn } from "@/shared/lib";

// `aria-keyshortcuts` for the pane toggles in `shortcuts.ts` (Mod = ⌘ on macOS, Ctrl elsewhere).
const PANE_KEY_SHORTCUTS = { primary: "Meta+B Control+B", secondary: "Meta+Shift+B Control+Shift+B" } as const;

/**
 * Pathless layout route (no URL segment): the workbench stays mounted for every child route.
 * Only the center content swaps through <Outlet />; the agent input sits outside the outlet,
 * so it stays visible — and keeps its draft — when a changed file is opened.
 */
export const Route = createFileRoute("/_workbench")({
  // Projects, workspaces and open tabs are restored first (once), so the workbench never flashes empty.
  // The agent list is read into the query cache first, so the agent input has it on first render; it
  // rarely changes, so it is not re-read on every navigation.
  loader: async ({ context }) => {
    await startWindow();
    // The app opens on the welcome screen once per launch; every later visit goes straight to the workbench.
    if (takeLaunchWelcome()) throw redirect({ to: "/welcome" });
    // A failed read is kept in the cache as the query's error and shown by the agent input, so it is not rethrown here.
    await context.queryClient.query(agentsQueryOptions()).catch(() => undefined);
  },
  staleTime: Infinity,
  component: WorkbenchRoute,
});

function WorkbenchRoute() {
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
  const toggleConversation = useToggleConversationDrawer(activeWorkspaceId);
  const conversationExpanded = useConversationExpanded(activeWorkspaceId);
  useHotkey(shortcuts.toggleConversation.key, toggleConversation);
  const toggleTerminal = useToggleTerminal(activeWorkspaceId);
  useHotkey(shortcuts.toggleTerminal.key, toggleTerminal);
  const workspaceFolders = useWorkspaceFolders();
  const newChat = useNewChat(activeWorkspaceId);
  useHotkey(shortcuts.newChat.key, newChat);
  const panes = useWorkbenchPanes();
  useHotkey(shortcuts.togglePrimarySidebar.key, () => {
    panes.toggle("primary");
  });
  useHotkey(shortcuts.toggleSecondarySidebar.key, () => {
    panes.toggle("secondary");
  });
  const { workspaceId: fileWorkspaceId, _splat: currentFilePath = null } = useParams({ strict: false });

  const router = useRouter();
  const projectPath = useWorkspaceProject(activeWorkspaceId ?? "")?.folder?.path ?? null;
  const reviewError = useReviewPersistence(activeWorkspaceId, projectPath);
  const chatsError = useChatsPersistence(activeWorkspaceId, projectPath);
  const stateError = usePersistenceError();
  const saveError = stateError ?? reviewError ?? chatsError;
  const closeTab = useCloseFile();
  const openPath = fileWorkspaceId === activeWorkspaceId ? currentFilePath : null;
  const openFiles = useOpenFiles(activeWorkspaceId, openPath);

  function openFileRoute(workspaceId: string, path: string) {
    return navigate({ to: "/w/$workspaceId/files/$", params: { workspaceId, _splat: path } });
  }

  async function closeTabOf(path: string) {
    if (activeWorkspaceId === null) return;
    if (path !== openPath) {
      closeTab(activeWorkspaceId, path);
      return;
    }
    // Closing the shown file first moves to its neighbour (or the agent panel). That can be held back
    // by the unsaved-changes prompt, so the tab only goes away once the route really left the file.
    const { next } = closeFile(openFiles, path);
    const stayedPut = router.buildLocation({
      to: "/w/$workspaceId/files/$",
      params: { workspaceId: activeWorkspaceId, _splat: path },
    }).pathname;
    await (next === null ? navigate({ to: "/" }) : openFileRoute(activeWorkspaceId, next));
    if (router.state.location.pathname !== stayedPut) closeTab(activeWorkspaceId, path);
  }

  // Closing a project goes back to the welcome screen. Unsaved edits may hold the navigation back, so the
  // project only closes once the screen was really left.
  function closeProject() {
    void navigate({ to: "/welcome" }).then(() => {
      if (router.state.location.pathname === "/welcome") releaseProject();
    });
  }
  const onMenuCloseProject = useEffectEvent(closeProject);
  // File → Close Project (native menu).
  useEffect(() => onCloseProjectMenu(onMenuCloseProject), []);

  // This window's project was removed (here or in another window): there is nothing left to work on.
  const windowProjectId = useWindowProjectId();
  useEffect(() => {
    if (isDesktopApp() && windowProjectId === null) void navigate({ to: "/welcome" });
  }, [windowProjectId, navigate]);

  // An open file belongs to one workspace: switching or deleting that workspace closes it.
  useEffect(() => {
    if (fileWorkspaceId !== undefined && fileWorkspaceId !== activeWorkspaceId) void navigate({ to: "/" });
  }, [fileWorkspaceId, activeWorkspaceId, navigate]);

  return (
    <WorkbenchLayout
      panes={panes}
      mainTitle={
        openFiles.length > 0 ? (
          <OpenFileTabs
            paths={openFiles}
            className="mr-1 h-full min-w-0 flex-1 border-b-0 bg-transparent"
            currentPath={openPath}
            onSelect={(path) => {
              if (activeWorkspaceId !== null) void openFileRoute(activeWorkspaceId, path);
            }}
            onClose={(path) => {
              void closeTabOf(path);
            }}
          />
        ) : undefined
      }
      mainActions={
        <>
          <ActiveBranch
            onSwitched={() => {
              // The files on disk changed: leave the open file (unsaved edits still get their prompt).
              void navigate({ to: "/" });
            }}
          />
          <TerminalToggle workspaceId={activeWorkspaceId} />
        </>
      }
      primaryToggle={
        <PaneToggleButton
          side="left"
          name="workspaces"
          isOpen={!panes.collapsed.primary}
          keyShortcuts={PANE_KEY_SHORTCUTS.primary}
          shortcut={shortcuts.togglePrimarySidebar.key}
          onToggle={() => {
            panes.toggle("primary");
          }}
        />
      }
      secondaryToggle={
        <PaneToggleButton
          side="right"
          name="changed files"
          isOpen={!panes.collapsed.secondary}
          keyShortcuts={PANE_KEY_SHORTCUTS.secondary}
          shortcut={shortcuts.toggleSecondarySidebar.key}
          onToggle={() => {
            panes.toggle("secondary");
          }}
        />
      }
      primarySidebarName="workspaces"
      secondarySidebarName="changed files"
      primarySidebar={
        <SidebarLayout
          menu={
            // App menu: the items are still to be decided; add them here as NavMenuItem rows.
            <NavMenu label="App menu">
              <NavMenuItem
                icon={<FolderOpen aria-hidden />}
                label="All projects"
                onPress={() => {
                  void navigate({ to: "/welcome" });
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
                icon={<Bot aria-hidden />}
                label="Agents"
                onPress={() => {
                  void navigate({ to: "/agents" });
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
          footer={<p className="px-3 py-2 text-right text-xs text-muted-foreground">v{APP_VERSION}</p>}
        >
          <WorkspacesPanel newWorkspaceKey={shortcuts.newWorkspace.key} onCloseProject={closeProject} />
        </SidebarLayout>
      }
      main={
        <div className="flex h-full min-h-0 flex-col">
          {saveError && (
            <InlineNotice tone="warning" icon={<TriangleAlert aria-hidden />}>
              {stateError
                ? "Your projects and workspaces could not be saved or restored, so changes may be lost when the app closes. "
                : "Your review comments could not be saved or restored, so they may be lost when the app closes. "}
              {saveError.message}
            </InlineNotice>
          )}
          <div className="min-h-0 flex-1">
            <Outlet />
          </div>
        </div>
      }
      bottomPanel={<TerminalPanel workspaces={workspaceFolders} activeWorkspaceId={activeWorkspaceId} />}
      mainFooterFills={openPath !== null && conversationExpanded}
      mainFooter={
        <div className={cn("flex flex-col gap-2", openPath !== null && conversationExpanded && "min-h-0 flex-1")}>
          <FeedbackBar
            workspaceId={activeWorkspaceId}
            onAddToMessage={appendToAgentDraft}
            addKeyShortcuts="Meta+Shift+E Control+Shift+E"
          />
          {/* The center shows the conversation itself on `/`; with a file open it moves into a drawer. */}
          {openPath === null ? (
            <AgentActivity workspaceId={activeWorkspaceId} />
          ) : (
            <ConversationDrawer workspaceId={activeWorkspaceId} keyShortcuts="Meta+J Control+J" />
          )}
          <AgentInput
            target={
              activeWorkspaceId !== null && projectPath !== null
                ? { workspaceId: activeWorkspaceId, projectPath }
                : null
            }
            onConnectAgent={() => {
              void navigate({ to: "/agents" });
            }}
          />
        </div>
      }
      secondarySidebar={
        <WorkspaceSidebar
          currentFilePath={fileWorkspaceId === activeWorkspaceId ? currentFilePath : null}
          onOpenFile={(path) => {
            if (activeWorkspaceId === null) return;
            void openFileRoute(activeWorkspaceId, path);
          }}
          onCurrentFileRemoved={() => {
            void navigate({ to: "/" });
          }}
        />
      }
    />
  );
}
