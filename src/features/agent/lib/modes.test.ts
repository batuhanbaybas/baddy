import { describe, expect, it } from "vitest";
import type { Agent } from "@/shared/types";
import { defaultModeId } from "./modes";

const agent: Agent = {
  id: "claude-code",
  name: "Claude Code",
  maker: "M",
  connection: { kind: "claude" },
  installed: true,
  models: [],
  modes: [
    { id: "default", name: "Ask before edits", description: "" },
    { id: "plan", name: "Plan only", description: "" },
  ],
};

describe("defaultModeId", () => {
  it("uses the mode the user chose", () => {
    expect(defaultModeId(agent, "plan")).toBe("plan");
  });

  it("falls back to the agent's first mode when nothing, or a mode that is gone, was chosen", () => {
    expect(defaultModeId(agent, undefined)).toBe("default");
    expect(defaultModeId(agent, "removed")).toBe("default");
  });

  it("has none for an agent without modes", () => {
    expect(defaultModeId({ ...agent, modes: [] }, "plan")).toBeNull();
  });
});
