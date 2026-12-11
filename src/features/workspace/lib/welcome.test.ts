import { describe, expect, it } from "vitest";
import { filterRecent, recentProjects, workspaceCountLabel } from "@/features/workspace/lib/welcome";
import type { Project, Workspace } from "@/features/workspace/model/workspaces";

const project = (id: string): Project => ({ id, name: id, source: "local", folder: null });
const workspace = (id: string, projectId: string): Workspace => ({ id, projectId, name: id });

describe("recentProjects", () => {
  const projects = [project("a"), project("b"), project("c")];
  const workspaces = [workspace("a1", "a"), workspace("b1", "b"), workspace("b2", "b")];

  it("puts the active project first and the others newest first", () => {
    const ids = recentProjects(projects, workspaces, "b2").map((entry) => entry.project.id);
    expect(ids).toEqual(["b", "c", "a"]);
  });

  it("resumes the active workspace, else the first one, else none", () => {
    const entries = recentProjects(projects, workspaces, "b2");
    expect(entries.map((entry) => entry.resumeWorkspaceId)).toEqual(["b2", null, "a1"]);
  });

  it("counts workspaces per project", () => {
    expect(recentProjects(projects, workspaces, null).map((entry) => entry.workspaceCount)).toEqual([0, 2, 1]);
  });
});

describe("workspaceCountLabel", () => {
  it("words zero, one and many", () => {
    expect([0, 1, 4].map(workspaceCountLabel)).toEqual(["No workspaces yet", "1 workspace", "4 workspaces"]);
  });
});

describe("filterRecent", () => {
  const folder = (path: string) => ({ path, name: path, isGitRepo: true, remoteUrl: null, branch: null });
  const entries = recentProjects(
    [
      { ...project("shop"), folder: folder("/code/store") },
      { ...project("Blog"), folder: folder("/code/site") },
    ],
    [],
    null,
  );

  it("matches the name or the folder, ignoring case", () => {
    expect(filterRecent(entries, "BLOG").map((entry) => entry.project.id)).toEqual(["Blog"]);
    expect(filterRecent(entries, "store").map((entry) => entry.project.id)).toEqual(["shop"]);
  });

  it("keeps everything for a blank query", () => {
    expect(filterRecent(entries, "  ")).toHaveLength(2);
  });
});
