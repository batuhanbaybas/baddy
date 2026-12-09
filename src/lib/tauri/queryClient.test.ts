import { describe, expect, it } from "vitest";
import { createQueryClient } from "./queryClient";
import { queryKeys } from "./queryKeys";

describe("createQueryClient", () => {
  it("never pauses on the online flag and never retries a failed command", () => {
    const { queries, mutations } = createQueryClient().getDefaultOptions();
    expect(queries?.networkMode).toBe("always");
    expect(queries?.retry).toBe(false);
    expect(mutations?.networkMode).toBe("always");
    expect(mutations?.retry).toBe(false);
  });
});

describe("queryKeys", () => {
  it("lets a project's directory prefix match each of its folders", () => {
    const prefix = queryKeys.directories("/demo");
    expect(queryKeys.directory("/demo", "src").slice(0, prefix.length)).toEqual(prefix);
  });

  it("keeps different projects and files apart", () => {
    expect(queryKeys.file("/a", "x.ts")).not.toEqual(queryKeys.file("/b", "x.ts"));
    expect(queryKeys.file("/a", "x.ts")).not.toEqual(queryKeys.baseFile("/a", "x.ts"));
  });
});
