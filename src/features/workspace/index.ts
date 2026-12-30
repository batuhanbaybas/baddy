// Public API of the workspace feature — the only export surface.
export { useOpenNewWorkspace } from "./model/commands";
export { closeFile } from "./lib/openFiles";
export { usePersistenceError } from "./model/persistence";
export { useCloseFile, useOpenFiles } from "./model/openFilesStore";
export {
  useActiveWorkspaceId,
  useProjectFolders,
  useWindowProjectId,
  useWorkspaceFolders,
  useWorkspaceProject,
} from "./model/store";
export type { Project, Workspace } from "./model/workspaces";
export { startWindow } from "./model/startWindow";
export { releaseProject } from "./model/projectWindow";
export { takeLaunchWelcome } from "./model/launch";
export { WelcomePage } from "./ui/WelcomePage";
export { ActiveBranch } from "./ui/ActiveBranch";
export { WorkspaceSidebar } from "./ui/WorkspaceSidebar";
export type { WorkspaceSidebarProps } from "./ui/WorkspaceSidebar";
export { WorkspacesPanel } from "./ui/WorkspacesPanel";
export { OpenFileTabs } from "./ui/OpenFileTabs";
export { ReviewedButton } from "./ui/ReviewedButton";
