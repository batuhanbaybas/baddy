import { describe, expect, it } from "vitest";
import { parseAppState, toAppStateFile, type AppState } from "./appState";

const folder = { path: "/demo", name: "demo", isGitRepo: true, remoteUrl: null, branch: "main" };

const state: AppState = {
  projects: [{ id: "p1", name: "demo", source: "local", folder }],
  workspaces: [{ id: "w1", projectId: "p1", name: "task" }],
  activeWorkspaceId: "w1",
  openFiles: { w1: ["src/a.ts", "README.md"] },
  reviewed: { w1: { "src/a.ts": "modified:3:1" } },
};

describe("parseAppState", () => {
  it("reads back what toAppStateFile wrote, through JSON", () => {
    expect(parseAppState(JSON.parse(JSON.stringify(toAppStateFile(state))))).toEqual(state);
  });

  it("rejects anything that is not a version-1 state", () => {
    expect(parseAppState(null)).toBeNull();
    expect(parseAppState([])).toBeNull();
    expect(parseAppState({ ...toAppStateFile(state), version: 2 })).toBeNull();
    expect(parseAppState({ projects: [] })).toBeNull();
  });

  it("drops malformed projects and the workspaces that belonged to them", () => {
    const parsed = parseAppState({
      ...toAppStateFile(state),
      projects: [{ id: "p1", name: "demo", source: "ftp", folder: null }, 42],
    });
    expect(parsed).toEqual({ projects: [], workspaces: [], activeWorkspaceId: null, openFiles: {}, reviewed: {} });
  });

  it("drops a project whose folder is malformed instead of guessing", () => {
    const parsed = parseAppState({
      ...toAppStateFile(state),
      projects: [{ ...state.projects[0], folder: { path: 1 } }],
    });
    expect(parsed?.projects).toEqual([]);
  });

  it("forgets an active workspace and tabs that point at a missing workspace", () => {
    const parsed = parseAppState({
      ...toAppStateFile(state),
      activeWorkspaceId: "gone",
      openFiles: { w1: ["a.ts"], gone: ["b.ts"], w2: "not a list" },
    });
    expect(parsed?.activeWorkspaceId).toBeNull();
    expect(parsed?.openFiles).toEqual({ w1: ["a.ts"] });
  });

  it("accepts a project without a local folder", () => {
    const parsed = parseAppState({
      ...toAppStateFile(state),
      projects: [{ id: "p1", name: "demo", source: "github", folder: null }],
    });
    expect(parsed?.projects[0]?.folder).toBeNull();
  });
});

describe("parseAppState reviewed marks", () => {
  it("reads a file saved before reviewed marks existed as having none", () => {
    const older: Record<string, unknown> = { ...toAppStateFile(state) };
    delete older.reviewed;
    expect(parseAppState(older)?.reviewed).toEqual({});
  });

  it("drops marks of unknown workspaces and marks that are not text", () => {
    const parsed = parseAppState({
      ...toAppStateFile(state),
      reviewed: { w1: { "a.ts": "modified:1:1", "b.ts": 5 }, gone: { "c.ts": "added:1:0" }, w2: "nope" },
    });
    expect(parsed?.reviewed).toEqual({ w1: { "a.ts": "modified:1:1" } });
  });
});
