import { describe, expect, it } from "vitest";
import {
  NAME_MAX_LENGTH,
  copyWorkspaceName,
  normalizeName,
  removeWorkspaces,
  renameWorkspaceIn,
  resolveNewWorkspaceProjectId,
  suggestWorkspaceName,
  validateName,
  validateProjectFolder,
  type Project,
  type Workspace,
} from "./workspaces";

describe("normalizeName", () => {
  it("trims and collapses whitespace", () => {
    expect(normalizeName("  my \t  app \n")).toBe("my app");
  });
});

describe("validateName", () => {
  it("accepts a new name", () => {
    expect(validateName("Landing page", ["Baddy"], "project")).toBeNull();
  });

  it("rejects blank names, naming the kind", () => {
    expect(validateName("   ", [], "project")).toBe("Enter a name for the project.");
    expect(validateName("", [], "workspace")).toBe("Enter a name for the workspace.");
  });

  it("rejects names that are too long", () => {
    expect(validateName("a".repeat(NAME_MAX_LENGTH + 1), [], "project")).toBe("Use 64 characters or fewer.");
    expect(validateName("a".repeat(NAME_MAX_LENGTH), [], "project")).toBeNull();
  });

  it("rejects duplicates regardless of case and spacing", () => {
    expect(validateName("  baddy ", ["Baddy"], "workspace")).toBe("A workspace with this name already exists.");
  });
});

describe("suggestWorkspaceName", () => {
  const pool = ["oslo", "riga", "kyoto"];

  it("starts at the randomly picked city", () => {
    expect(suggestWorkspaceName([], () => 0.5, pool)).toBe("riga");
  });

  it("skips taken cities", () => {
    expect(suggestWorkspaceName(["riga", "Kyoto"], () => 0.5, pool)).toBe("oslo");
  });

  it("adds the smallest free version suffix when every city is taken", () => {
    expect(suggestWorkspaceName(["oslo", "riga", "kyoto"], () => 0, pool)).toBe("oslo-v2");
    expect(suggestWorkspaceName(["oslo", "riga", "kyoto", "oslo-v2"], () => 0, pool)).toBe("riga-v2");
  });

  it("uses the built-in city list by default", () => {
    expect(suggestWorkspaceName([], () => 0)).toBe("amsterdam");
  });
});

describe("resolveNewWorkspaceProjectId", () => {
  const projects: Project[] = [
    { id: "p1", name: "Baddy", source: "local", folder: null },
    { id: "p2", name: "Site", source: "github", folder: null },
  ];
  const workspaces: Workspace[] = [{ id: "w1", projectId: "p2", name: "oslo" }];

  it("uses the active workspace's project", () => {
    expect(resolveNewWorkspaceProjectId(projects, workspaces, "w1")).toBe("p2");
  });

  it("falls back to the first project", () => {
    expect(resolveNewWorkspaceProjectId(projects, workspaces, null)).toBe("p1");
    expect(resolveNewWorkspaceProjectId(projects, workspaces, "gone")).toBe("p1");
  });

  it("returns null when there are no projects", () => {
    expect(resolveNewWorkspaceProjectId([], [], null)).toBeNull();
  });
});

describe("validateProjectFolder", () => {
  const folder = {
    path: "/work/baddy",
    name: "baddy",
    isGitRepo: true,
    remoteUrl: null,
    branch: "main",
  };
  const projects: Project[] = [{ id: "p1", name: "Baddy", source: "local", folder }];

  it("requires a folder for a local project", () => {
    expect(validateProjectFolder("local", null, [])).toBe("Choose the project's folder.");
  });

  it("rejects a folder that is already a project", () => {
    expect(validateProjectFolder("local", folder, projects)).toBe("This folder is already a project.");
  });

  it("accepts a new folder, and other sources without one", () => {
    expect(validateProjectFolder("local", { ...folder, path: "/work/site" }, projects)).toBeNull();
    expect(validateProjectFolder("github", null, projects)).toBeNull();
  });
});

describe("removeWorkspaces", () => {
  const workspaces: Workspace[] = [
    { id: "w1", projectId: "p1", name: "Tokyo" },
    { id: "w2", projectId: "p1", name: "Lima" },
    { id: "w3", projectId: "p2", name: "Oslo" },
  ];

  it("keeps the selection when another workspace is removed", () => {
    expect(removeWorkspaces(workspaces, "w1", (workspace) => workspace.id === "w3")).toEqual({
      workspaces: workspaces.slice(0, 2),
      activeWorkspaceId: "w1",
    });
  });

  it("moves the selection to a workspace of the same project", () => {
    expect(removeWorkspaces(workspaces, "w1", (workspace) => workspace.id === "w1").activeWorkspaceId).toBe("w2");
  });

  it("clears the selection when the project has no workspaces left", () => {
    const result = removeWorkspaces(workspaces, "w3", (workspace) => workspace.projectId === "p2");
    expect(result.workspaces.map((workspace) => workspace.id)).toEqual(["w1", "w2"]);
    expect(result.activeWorkspaceId).toBeNull();
  });
});

describe("renameWorkspaceIn", () => {
  const list: Workspace[] = [
    { id: "a", projectId: "p", name: "lisbon" },
    { id: "b", projectId: "p", name: "oslo" },
  ];

  it("renames only the chosen workspace and tidies the name", () => {
    expect(renameWorkspaceIn(list, "b", "  new   task ")).toEqual([
      list[0],
      { id: "b", projectId: "p", name: "new task" },
    ]);
  });

  it("leaves the list alone for an unknown id", () => {
    expect(renameWorkspaceIn(list, "zzz", "x")).toEqual(list);
  });
});

describe("copyWorkspaceName", () => {
  it("adds copy, then a number once taken", () => {
    expect(copyWorkspaceName("lisbon", ["lisbon"])).toBe("lisbon copy");
    expect(copyWorkspaceName("lisbon", ["lisbon", "Lisbon Copy"])).toBe("lisbon copy 2");
    expect(copyWorkspaceName("lisbon", ["lisbon", "lisbon copy", "lisbon copy 2"])).toBe("lisbon copy 3");
  });

  it("stays within the name limit", () => {
    const long = "x".repeat(NAME_MAX_LENGTH);
    const copy = copyWorkspaceName(long, [long]);
    expect(copy.length).toBeLessThanOrEqual(NAME_MAX_LENGTH);
    expect(copy.endsWith(" copy")).toBe(true);
  });
});
