import { describe, expect, it } from "vitest";
import type { Agent, AgentModel } from "@/shared/types";
import {
  agentsForPicker,
  availableModels,
  DEFAULT_SHOWN_MODELS,
  modelLabel,
  normalizeChoice,
  parseChosenModels,
  parseStringRecord,
  shownModels,
} from "./models";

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

describe("shownModels", () => {
  const haiku = model("haiku", "Haiku 5.5");
  const all = [standard, opus, sonnet, haiku];

  it("shows the first three until the user chose", () => {
    expect(DEFAULT_SHOWN_MODELS).toBe(3);
    expect(shownModels(all, undefined)).toEqual([standard, opus, sonnet]);
    expect(shownModels([opus], undefined)).toEqual([opus]);
  });

  it("shows the chosen models in the agent's order", () => {
    expect(shownModels(all, ["haiku", "opus"])).toEqual([opus, haiku]);
  });

  it("falls back to the default when the choice matches nothing", () => {
    expect(shownModels(all, ["gone"])).toEqual([standard, opus, sonnet]);
    expect(shownModels(all, [])).toEqual([standard, opus, sonnet]);
    expect(shownModels([], undefined)).toEqual([]);
  });
});

describe("normalizeChoice", () => {
  it("keeps known ids in list order", () => {
    expect(normalizeChoice([opus, sonnet], ["sonnet", "gone", "opus"])).toEqual(["opus", "sonnet"]);
  });

  it("refuses an empty choice so one model always stays on", () => {
    expect(normalizeChoice([opus, sonnet], [])).toBeNull();
    expect(normalizeChoice([opus], ["gone"])).toBeNull();
  });
});

describe("agentsForPicker", () => {
  const agent: Agent = {
    id: "claude-code",
    name: "Claude Code",
    maker: "M",
    connection: { kind: "claude" },
    installed: true,
    models: [standard],
    modes: [],
  };

  it("uses each agent's own models, narrowed to the chosen ones", () => {
    const [picked] = agentsForPicker([agent], { "claude-code": [opus, sonnet] }, { "claude-code": ["sonnet"] });
    expect(picked?.models).toEqual([sonnet]);
  });

  it("shows the built-in models until the agent's list is known", () => {
    const [picked] = agentsForPicker([agent], {}, {});
    expect(picked?.models).toEqual([standard]);
  });
});

describe("parseChosenModels", () => {
  it("keeps valid lists and drops everything else", () => {
    expect(parseChosenModels({ a: ["x", "y"], b: "z", c: [1], d: [] })).toEqual({ a: ["x", "y"], d: [] });
    for (const bad of [null, undefined, "a", 3, ["x"]]) expect(parseChosenModels(bad)).toEqual({});
  });
});

describe("parseStringRecord", () => {
  it("keeps string values and drops everything else", () => {
    expect(parseStringRecord({ a: "plan", b: 3, c: null })).toEqual({ a: "plan" });
    for (const bad of [null, undefined, "a", 3]) expect(parseStringRecord(bad)).toEqual({});
  });
});
