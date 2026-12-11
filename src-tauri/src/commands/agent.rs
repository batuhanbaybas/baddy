//! Commands about the agent catalog: which agents exist and which models an agent offers.

use std::time::Duration;

use crate::acp;
use crate::agent_launch::{is_installed, launch_for_id};
use crate::agents::{Agent, AgentModel, agent_catalog, provider};
use crate::error::{AppError, AppResult};

#[tauri::command]
pub fn list_agents() -> AppResult<Vec<Agent>> {
    Ok(agent_catalog()
        .into_iter()
        .map(|agent| Agent {
            installed: provider(&agent.id).is_some_and(is_installed),
            ..agent
        })
        .collect())
}

/// How long listing the models may take: the first run downloads the adapter with `npx`.
const MODEL_LIST_LIMIT: Duration = Duration::from_secs(90);

/// The models the agent itself offers, with their full names and versions ("Opus 5.5"). Starts the agent, opens a
/// session in an empty folder of baddy's own (no project is read and nothing is sent to the model) and stops it.
#[tauri::command]
pub async fn list_agent_models(agent_id: String) -> AppResult<Vec<AgentModel>> {
    let launch = launch_for_id(&agent_id)
        .ok_or_else(|| AppError::NotFound(format!("agent '{agent_id}'")))?;
    let folder = std::env::temp_dir().join("baddy-model-list");
    std::fs::create_dir_all(&folder)?;
    let listed = acp::probe_models(&launch, folder, MODEL_LIST_LIMIT).await?;
    Ok(listed
        .into_iter()
        .map(|model| AgentModel {
            id: model.value,
            name: model.name,
            description: model.description,
        })
        .collect())
}
