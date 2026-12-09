import { describe, expect, it } from "vitest";
import { groupedShortcuts, shortcuts } from "./shortcuts";

describe("groupedShortcuts", () => {
  it("lists every shortcut exactly once", () => {
    const listed = groupedShortcuts().flatMap((group) => group.items.map((item) => item.key));
    expect(listed.sort()).toEqual(
      Object.values(shortcuts)
        .map((shortcut) => shortcut.key)
        .sort(),
    );
  });

  it("leaves out empty groups and keeps the group order", () => {
    const only = [{ key: "Mod-s", group: "Files", description: "Save" }] as const;
    expect(groupedShortcuts(only).map((group) => group.title)).toEqual(["Files"]);
    expect(groupedShortcuts().map((group) => group.title)).toEqual(["Workspace", "Review", "Files"]);
  });
});
