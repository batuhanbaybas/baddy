//! Checks a message before it is sent: a known agent, a plausible model value, a known mode, not blank.

use super::types::{Agent, AgentMessage};
use crate::error::{AppError, AppResult};

/// Whether `id` looks like a model value an agent can name: its built-in aliases, or any value from the agent's
/// own list (`list_agent_models`, e.g. `claude-opus-5`). The agent decides whether it knows it.
fn is_model_value(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 100
        && id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.' | ':' | '[' | ']'))
}

/// Checks that a message targets a known agent, a model value and a known mode, and is not blank.
pub fn validate_message(catalog: &[Agent], request: &AgentMessage) -> AppResult<()> {
    let agent = catalog
        .iter()
        .find(|agent| agent.id == request.agent_id)
        .ok_or_else(|| AppError::NotFound(format!("agent '{}'", request.agent_id)))?;
    if !is_model_value(&request.model_id) {
        return Err(AppError::NotFound(format!(
            "model '{}' for {}",
            request.model_id, agent.name
        )));
    }
    if !agent.modes.iter().any(|mode| mode.id == request.mode_id) {
        return Err(AppError::NotFound(format!(
            "mode '{}' for {}",
            request.mode_id, agent.name
        )));
    }
    if request.message.trim().is_empty() {
        return Err(AppError::InvalidInput("the message is empty".into()));
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::super::catalog::agent_catalog;
    use super::*;

    fn request(agent_id: &str, model_id: &str, message: &str) -> AgentMessage {
        AgentMessage {
            workspace_id: "w1".into(),
            project_path: "/tmp/project".into(),
            agent_id: agent_id.into(),
            model_id: model_id.into(),
            mode_id: "default".into(),
            message: message.into(),
        }
    }

    #[test]
    fn validation_rejects_unknown_agents_models_and_blank_messages() {
        let catalog = agent_catalog();
        assert_eq!(
            validate_message(&catalog, &request("nope", "default", "hi"))
                .unwrap_err()
                .kind(),
            "notFound"
        );
        assert_eq!(
            validate_message(&catalog, &request("claude-code", "no pe", "hi"))
                .unwrap_err()
                .kind(),
            "notFound"
        );
        assert_eq!(
            validate_message(&catalog, &request("claude-code", "default", "  \n"))
                .unwrap_err()
                .kind(),
            "invalidInput"
        );
        let mut unknown_mode = request("claude-code", "default", "hi");
        unknown_mode.mode_id = "bypassPermissions".into();
        assert_eq!(
            validate_message(&catalog, &unknown_mode)
                .unwrap_err()
                .kind(),
            "notFound"
        );
        assert!(validate_message(&catalog, &request("claude-code", "opus", "Fix it")).is_ok());
        assert!(
            validate_message(&catalog, &request("claude-code", "claude-opus-5", "Fix it")).is_ok()
        );
        assert_eq!(
            validate_message(&catalog, &request("claude-code", "", "hi"))
                .unwrap_err()
                .kind(),
            "notFound"
        );
    }
}
