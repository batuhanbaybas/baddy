/**
 * Query keys of every Rust-backed query, in one place so a feature can invalidate another feature's data
 * (e.g. saving a file refreshes the changed-files list) without copying key strings. Each key starts
 * with the command's area and narrows down, so `directories(path)` also matches every `directory(path, dir)`.
 */
export const queryKeys = {
  agents: () => ["agents"] as const,
  agentModels: (agentId: string) => ["agentModels", agentId] as const,
  claudeAccount: () => ["claudeAccount"] as const,
  rules: () => ["rules"] as const,
  projectChanges: (projectPath: string) => ["projectChanges", projectPath] as const,
  gitBranches: (projectPath: string) => ["gitBranches", projectPath] as const,
  gitStatus: (projectPath: string) => ["gitStatus", projectPath] as const,
  directories: (projectPath: string) => ["directory", projectPath] as const,
  directory: (projectPath: string, relativeDir: string) => ["directory", projectPath, relativeDir] as const,
  file: (projectPath: string, relativePath: string) => ["file", projectPath, relativePath] as const,
  baseFile: (projectPath: string, relativePath: string) => ["baseFile", projectPath, relativePath] as const,
};
