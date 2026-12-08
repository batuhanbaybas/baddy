import { describe, expect, it } from "vitest";
import type { FileTreeDirectory } from "@/shared/ui";
import { foldersToLoad, foldersToRefresh } from "./fileTree";

describe("foldersToLoad", () => {
  const directories = new Map<string, FileTreeDirectory>([
    ["", { status: "loaded", entries: [] }],
    ["src", { status: "loaded", entries: [] }],
    ["docs", { status: "loading" }],
    ["broken", { status: "error", message: "Permission denied" }],
  ]);

  it("loads folders opened for the first time", () => {
    expect(foldersToLoad(new Set(), new Set(["lib"]), directories)).toEqual(["lib"]);
  });

  it("skips folders already read, being read, or open before", () => {
    expect(foldersToLoad(new Set(["lib"]), new Set(["lib", "src", "docs"]), directories)).toEqual([]);
  });

  it("retries a folder that failed when it is opened again", () => {
    expect(foldersToLoad(new Set(), new Set(["broken"]), directories)).toEqual(["broken"]);
  });
});

describe("foldersToRefresh", () => {
  it("returns the root first, then the open folders", () => {
    expect(foldersToRefresh(new Set(["src/app", "docs"]))).toEqual(["", "docs", "src/app"]);
  });
});
