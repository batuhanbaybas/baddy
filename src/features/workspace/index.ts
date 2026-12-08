// Public API of the workspace feature — the only export surface.
export { useOpenNewWorkspace } from "./model/commands";
export { useActiveWorkspaceId, useWorkspaceProject } from "./model/store";
export type { Project, Workspace } from "./model/workspaces";
export { WorkspaceSidebar } from "./ui/WorkspaceSidebar";
export type { WorkspaceSidebarProps } from "./ui/WorkspaceSidebar";
export { WorkspacesPanel } from "./ui/WorkspacesPanel";
