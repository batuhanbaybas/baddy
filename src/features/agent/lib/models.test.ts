import { describe, expect, it } from "vitest";
import type { Agent, AgentModel } from "@/shared/types";
import { agentsForPicker, availableModels, modelLabel, parseHiddenModels, toggleHidden, visibleModels } from "./models";

const model = (id: string, name = id, description: string | null = null): AgentModel => ({ id, name, description });
const opus = model("opus", "Opus 5.5");
const sonnet = model("sonnet", "Sonnet 5.5");
const standard = model("default", "Default");

describe("modelLabel", () => {
  it("names the model the default entry runs", () => {
    expect(modelLabel(model("default", "Default (recommended)", "Opus 5.5 · Best for most tasks"))).toBe(
      "Default (Opus 5.5)",
    );
  });

  it("keeps the agent's own name for the other models and for a default without a note", () => {
    expect(modelLabel(opus)).toBe("Opus 5.5");
    expect(modelLabel(model("default", "Default (recommended)", "  "))).toBe("Default (recommended)");
    expect(modelLabel(standard)).toBe("Default");
  });
});

describe("availableModels", () => {
  it("prefers what the agent offers and falls back to the built-in list", () => {
    expect(availableModels([standard], [opus, sonnet])).toEqual([opus, sonnet]);
    expect(availableModels([standard], [])).toEqual([standard]);
    expect(availableModels([standard], undefined)).toEqual([standard]);
  });
});

describe("visibleModels and toggleHidden", () => {
  it("leaves out the switched-off models but never shows an empty list", () => {
    expect(visibleModels([opus, sonnet], ["sonnet"])).toEqual([opus]);
    expect(visibleModels([opus, sonnet], ["opus", "sonnet"])).toEqual([opus]);
    expect(visibleModels([], ["opus"])).toEqual([]);
  });

  it("switches a model off and on again", () => {
    const off = toggleHidden([opus, sonnet], [], "sonnet");
    expect(off).toEqual(["sonnet"]);
    expect(toggleHidden([opus, sonnet], off, "sonnet")).toEqual([]);
  });

  it("does not switch off the last model that is shown", () => {
    expect(toggleHidden([opus, sonnet], ["sonnet"], "opus")).toEqual(["sonnet"]);
    expect(toggleHidden([opus], [], "opus")).toEqual([]);
  });
});

describe("agentsForPicker", () => {
  const agent: Agent = { id: "claude-code", name: "Claude Code", models: [standard], modes: [] };

  it("uses each agent's own models, without the hidden ones", () => {
    const [picked] = agentsForPicker([agent], { "claude-code": [opus, sonnet] }, { "claude-code": ["opus"] });
    expect(picked?.models).toEqual([sonnet]);
  });

  it("shows the built-in models until the agent's list is known", () => {
    const [picked] = agentsForPicker([agent], {}, {});
    expect(picked?.models).toEqual([standard]);
  });
});

describe("parseHiddenModels", () => {
  it("keeps valid lists and drops everything else", () => {
    expect(parseHiddenModels({ a: ["x", "y"], b: "z", c: [1], d: [] })).toEqual({ a: ["x", "y"], d: [] });
    for (const bad of [null, undefined, "a", 3, ["x"]]) expect(parseHiddenModels(bad)).toEqual({});
  });
});
