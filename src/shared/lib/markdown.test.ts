import { describe, expect, it } from "vitest";
import { externalHref, markdownToPlainLine } from "./markdown";

describe("externalHref", () => {
  it("keeps web and mail addresses", () => {
    expect(externalHref("https://tauri.app/docs")).toBe("https://tauri.app/docs");
    expect(externalHref("http://localhost:1420")).toBe("http://localhost:1420");
    expect(externalHref("mailto:someone@example.com")).toBe("mailto:someone@example.com");
  });

  it("drops relative paths, anchors and other protocols", () => {
    expect(externalHref("src/main.ts")).toBeNull();
    expect(externalHref("#usage")).toBeNull();
    expect(externalHref("javascript:alert(1)")).toBeNull();
    expect(externalHref("file:///etc/passwd")).toBeNull();
    expect(externalHref(undefined)).toBeNull();
  });
});

describe("markdownToPlainLine", () => {
  it("removes emphasis, code and link markers", () => {
    expect(markdownToPlainLine("I **fixed** the `parse` bug in [the parser](src/parse.ts).")).toBe(
      "I fixed the parse bug in the parser.",
    );
    expect(markdownToPlainLine("This is *really* done and __bold__.")).toBe("This is really done and bold.");
  });

  it("removes headings, quotes and list markers and joins lines", () => {
    expect(markdownToPlainLine("## Summary\n- added a test\n1. ran it\n> note")).toBe(
      "Summary added a test ran it note",
    );
  });

  it("keeps code inside fences but drops the fences", () => {
    expect(markdownToPlainLine("Run:\n```bash\nyarn test\n```")).toBe("Run: yarn test");
  });

  it("leaves underscores and stars inside words alone", () => {
    expect(markdownToPlainLine("snake_case_name and 2*3*4")).toBe("snake_case_name and 2*3*4");
  });
});
