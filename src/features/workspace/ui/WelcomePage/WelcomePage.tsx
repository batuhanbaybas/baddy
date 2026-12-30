import { useEffect, useRef, useState, type ReactNode } from "react";
import { CloudDownload, FolderOpen, SearchX } from "lucide-react";
import { markWelcomeIntroPlayed, wasWelcomeIntroPlayed } from "@/features/workspace/model/launch";
import { openProject, releaseProject } from "@/features/workspace/model/projectWindow";
import { filterRecent, recentProjects } from "@/features/workspace/lib/welcome";
import {
  useActiveWorkspaceId,
  useProjects,
  useWindowProjectId,
  useWorkspaceDialog,
  useWorkspaceActions,
  useWorkspaces,
} from "@/features/workspace/model/store";
import { ProjectCard } from "@/features/workspace/ui/WelcomePage/ProjectCard";
import { WorkspaceDialog } from "@/features/workspace/ui/WorkspaceDialog";
import { Button, EmptyState, Grid, GridItem, LogoMark, TextInputField, TitleBar, Wordmark } from "@/shared/ui";

export type WelcomePageProps = {
  /** Leave the welcome screen for the workbench (the active workspace is already chosen). */
  onEnter: () => void;
  /** Links to the app's other pages (a `NavMenu`), shown in the left column under the name. */
  menu?: ReactNode;
};

/**
 * The screen the app opens on, in the style of JetBrains' start window: the app's name and menu on the left, the
 * user's projects on the right (searchable), with Open and Clone on top. Choosing a project (or creating its
 * first workspace) goes straight into the workbench.
 */
export function WelcomePage({ onEnter, menu }: WelcomePageProps) {
  const projects = useProjects();
  const workspaces = useWorkspaces();
  const activeWorkspaceId = useActiveWorkspaceId();
  const { openAddProject, confirmRemoveProject } = useWorkspaceActions();
  const windowProjectId = useWindowProjectId();
  const [query, setQuery] = useState("");
  // The wordmark plays its intro on the first visit of a session only, not when the user comes back to this screen.
  const [playIntro] = useState(() => !wasWelcomeIntroPlayed());
  useEffect(() => {
    markWelcomeIntroPlayed();
  }, []);
  const all = recentProjects(projects, workspaces, activeWorkspaceId);
  const entries = filterRecent(all, query);

  // A workspace created from here (new project, or "New workspace") is the user's next step: go work in it. Only
  // this window's project counts: other windows add workspaces too.
  const ownCount = workspaces.filter((workspace) => workspace.projectId === windowProjectId).length;
  const seen = useRef({ projectId: windowProjectId, count: ownCount });
  useEffect(() => {
    if (seen.current.projectId === windowProjectId && ownCount > seen.current.count) onEnter();
    seen.current = { projectId: windowProjectId, count: ownCount };
  }, [windowProjectId, ownCount, onEnter]);

  // Backing out of the first "New workspace" leaves nothing to work on: free the window for the next choice.
  const dialog = useWorkspaceDialog();
  useEffect(() => {
    if (dialog === null && windowProjectId !== null && ownCount === 0) releaseProject();
  }, [dialog, windowProjectId, ownCount]);

  const addButtons = (
    <>
      <Button
        onPress={() => {
          openAddProject("local");
        }}
      >
        <FolderOpen aria-hidden />
        Open project
      </Button>
      <Button
        variant="outline"
        onPress={() => {
          openAddProject("github");
        }}
      >
        <CloudDownload aria-hidden />
        Clone a repository
      </Button>
    </>
  );

  return (
    <div className="flex h-dvh min-h-0 bg-background text-foreground">
      <aside className="flex w-60 shrink-0 flex-col border-r bg-sidebar text-sidebar-foreground">
        <TitleBar leadingInset />
        <div className="flex flex-col gap-3 px-5 pt-4 pb-6">
          <LogoMark className="size-14" />
          <div className="flex flex-col gap-1.5">
            <h1 aria-label="baddy" className="pt-3 text-4xl">
              <Wordmark animated={playIntro} />
            </h1>
            <p className="text-xs text-muted-foreground">
              Read what your agent changed, comment on any line, send feedback back.
            </p>
          </div>
        </div>
        {menu}
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <TitleBar />
        <main className="min-h-0 flex-1 overflow-auto">
          <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-8 pt-4 pb-12">
            <header className="flex flex-col gap-1">
              <h2 className="text-2xl font-semibold tracking-tight">Projects</h2>
              <p className="text-sm text-muted-foreground">Pick up where you left off, or open something new.</p>
            </header>
            {all.length === 0 ? (
              <div className="flex flex-col items-center gap-6 rounded-2xl border border-dashed px-6 py-14">
                <EmptyState
                  title="Open your first project"
                  description="Choose a folder with your agent's code, or clone a repository, to start reviewing it."
                  icon={<FolderOpen aria-hidden />}
                />
                <div className="flex gap-2">{addButtons}</div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-end gap-3">
                  <TextInputField
                    label="Search projects"
                    hideLabel
                    placeholder="Search projects"
                    value={query}
                    onChange={setQuery}
                    className="min-w-48 flex-1"
                  />
                  <div className="flex gap-2">{addButtons}</div>
                </div>
                {entries.length === 0 ? (
                  <div className="h-48 rounded-2xl border border-dashed">
                    <EmptyState
                      title="No project matches"
                      description="Try another name, or clear the search."
                      icon={<SearchX aria-hidden />}
                    />
                  </div>
                ) : (
                  <Grid gap="md" aria-label="Projects" role="list">
                    {entries.map((entry) => (
                      <GridItem key={entry.project.id} span={{ base: 12, md: 6 }} role="listitem">
                        <ProjectCard
                          entry={entry}
                          onOpen={() => {
                            void openProject(entry.project.id).then((canEnter) => {
                              if (canEnter) onEnter();
                            });
                          }}
                          onNewWorkspace={() => {
                            void openProject(entry.project.id, true);
                          }}
                          onRemove={() => {
                            confirmRemoveProject(entry.project.id);
                          }}
                        />
                      </GridItem>
                    ))}
                  </Grid>
                )}
              </>
            )}
          </div>
        </main>
      </div>
      <WorkspaceDialog />
    </div>
  );
}
