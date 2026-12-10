import { describe, expect, it } from "vitest";
import { fileUri, projectFileUri, relativePathFromUri } from "./uri";

describe("fileUri", () => {
  it("encodes spaces and other special characters per segment", () => {
    expect(fileUri("/Users/me/my project/a#b.ts")).toBe("file:///Users/me/my%20project/a%23b.ts");
  });

  it("handles Windows paths", () => {
    expect(fileUri("C:\\Users\\me\\app")).toBe("file:///C:/Users/me/app");
  });
});

describe("projectFileUri and relativePathFromUri", () => {
  it("round-trips a project file, also with a trailing slash on the folder", () => {
    for (const folder of ["/work/app", "/work/app/"]) {
      const uri = projectFileUri(folder, "src/héllo world.ts");
      expect(relativePathFromUri("/work/app", uri)).toBe("src/héllo world.ts");
    }
  });

  it("rejects files outside the project, other schemes and look-alike folders", () => {
    expect(relativePathFromUri("/work/app", "file:///work/other/a.ts")).toBeNull();
    expect(relativePathFromUri("/work/app", "file:///work/app2/a.ts")).toBeNull();
    expect(relativePathFromUri("/work/app", "https://example.com/work/app/a.ts")).toBeNull();
    expect(relativePathFromUri("/work/app", "file:///work/app")).toBeNull();
  });
});
