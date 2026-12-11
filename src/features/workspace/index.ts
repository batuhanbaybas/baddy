// Public API of the workspace feature — the only export surface.
export { useOpenNewWorkspace } from "./model/commands";
export { closeFile } from "./lib/openFiles";
export { restoreAppState, usePersistenceError } from "./model/persistence";
export { useCloseFile, useOpenFiles } from "./model/openFilesStore";
export { useActiveWorkspaceId, useWorkspaceProject } from "./model/store";
export type { Project, Workspace } from "./model/workspaces";
export { ActiveBranch } from "./ui/ActiveBranch";
export { WorkspaceSidebar } from "./ui/WorkspaceSidebar";
export type { WorkspaceSidebarProps } from "./ui/WorkspaceSidebar";
export { WorkspacesPanel } from "./ui/WorkspacesPanel";
export { OpenFileTabs } from "./ui/OpenFileTabs";
export { ReviewedButton } from "./ui/ReviewedButton";
