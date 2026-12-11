//! The agents baddy offers. Only Claude Code for now.

use super::types::{Agent, AgentMode, AgentModel};

fn model(id: &str, name: &str) -> AgentModel {
    AgentModel {
        id: id.into(),
        name: name.into(),
        description: None,
    }
}

fn mode(id: &str, name: &str, description: &str) -> AgentMode {
    AgentMode {
        id: id.into(),
        name: name.into(),
        description: description.into(),
    }
}

fn agent(id: &str, name: &str, models: Vec<AgentModel>, modes: Vec<AgentMode>) -> Agent {
    Agent {
        id: id.into(),
        name: name.into(),
        models,
        modes,
    }
}

/// The agents baddy offers. Only Claude Code for now.
pub fn agent_catalog() -> Vec<Agent> {
    vec![agent(
        "claude-code",
        "Claude Code",
        vec![
            model("default", "Default"),
            model("opus", "Opus"),
            model("sonnet", "Sonnet"),
            model("haiku", "Haiku"),
        ],
        // Claude Code's permission modes. "Bypass permissions" is left out on purpose: baddy is for reviewing,
        // so the agent never skips asking. Once sessions exist the agent's own list replaces this one.
        vec![
            mode(
                "default",
                "Ask before edits",
                "Claude asks before it changes a file.",
            ),
            mode(
                "acceptEdits",
                "Edit automatically",
                "Claude edits files without asking; you review the changes afterwards.",
            ),
            mode(
                "plan",
                "Plan only",
                "Claude only describes what it would do and changes nothing.",
            ),
        ],
    )]
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn catalog_agents_have_unique_ids_and_a_default_model() {
        let catalog = agent_catalog();
        let mut ids: Vec<&str> = catalog.iter().map(|agent| agent.id.as_str()).collect();
        ids.sort_unstable();
        ids.dedup();
        assert_eq!(ids.len(), catalog.len());
        assert!(
            catalog
                .iter()
                .all(|agent| !agent.models.is_empty() && !agent.modes.is_empty())
        );
    }

    #[test]
    fn agents_serialize_in_camel_case() {
        let json = serde_json::to_value(agent_catalog()).unwrap();
        assert_eq!(json[0]["id"], "claude-code");
        assert_eq!(json[0]["models"][0]["id"], "default");
        assert_eq!(json[0]["models"][0]["name"], "Default");
        assert_eq!(json[0]["modes"][0]["id"], "default");
    }
}
