//! The agents baddy offers: Claude Code with its own models and modes, every other provider with generic ones.

use super::providers::{PROVIDERS, Provider, SignIn};
use super::types::{Agent, AgentMode, AgentModel, Connection};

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

fn connection(provider: &Provider) -> Connection {
    match provider.sign_in {
        SignIn::ClaudeAccount => Connection::Claude,
        SignIn::Terminal {
            install,
            sign_in,
            docs_url,
            cli,
        } => Connection::Terminal {
            can_sign_in: cli.login.is_some(),
            can_check: cli.status.is_some(),
            install: install.into(),
            sign_in: sign_in.into(),
            docs_url: docs_url.into(),
        },
    }
}

fn agent(provider: &Provider, models: Vec<AgentModel>, modes: Vec<AgentMode>) -> Agent {
    Agent {
        id: provider.id.into(),
        name: provider.name.into(),
        maker: provider.maker.into(),
        connection: connection(provider),
        installed: false,
        models,
        modes,
    }
}

/// What every agent but Claude Code starts with, until its own list (`list_agent_models`) replaces it: its default
/// model, and the one mode "the agent's own setting" (baddy only changes a mode the agent itself offers).
fn generic(provider: &Provider) -> Agent {
    agent(
        provider,
        vec![model("default", "Default")],
        vec![mode(
            "default",
            "Agent's default",
            "The agent works the way it is set up on this computer; it asks before risky steps.",
        )],
    )
}

/// The agents baddy offers, in the order the Agents page lists them: Claude Code first, then every other provider.
pub fn agent_catalog() -> Vec<Agent> {
    PROVIDERS
        .iter()
        .map(|provider| match provider.sign_in {
            SignIn::ClaudeAccount => claude(provider),
            SignIn::Terminal { .. } => generic(provider),
        })
        .collect()
}

fn claude(provider: &Provider) -> Agent {
    agent(
        provider,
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
    )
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
    fn every_provider_is_offered_with_claude_first() {
        let catalog = agent_catalog();
        assert_eq!(catalog.len(), PROVIDERS.len());
        assert_eq!(catalog[0].id, "claude-code");
    }

    #[test]
    fn agents_serialize_in_camel_case() {
        let json = serde_json::to_value(agent_catalog()).unwrap();
        assert_eq!(json[0]["id"], "claude-code");
        assert_eq!(json[0]["models"][0]["id"], "default");
        assert_eq!(json[0]["models"][0]["name"], "Default");
        assert_eq!(json[0]["modes"][0]["id"], "default");
        assert_eq!(json[0]["maker"], "Anthropic");
        assert_eq!(json[0]["connection"]["kind"], "claude");
        assert_eq!(json[1]["connection"]["kind"], "terminal");
        assert_eq!(json[1]["connection"]["signIn"], "codex login");
        assert_eq!(json[1]["installed"], false);
    }
}
