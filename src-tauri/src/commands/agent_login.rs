//! Commands for the other agents' own sign-in (Codex, Copilot, Cursor): status and the CLI's browser login.
//! One sign-in at a time, shared with Claude's (`SignInControl`); `cancel_claude_sign_in` stops either.

use std::sync::Arc;

use tauri::State;
use tokio::sync::Notify;

use crate::agent_login::{self, LoginState};
use crate::agents::provider;
use crate::claude_account::SIGN_IN_LIMIT;
use crate::commands::claude::SignInControl;
use crate::error::{AppError, AppResult};

fn known(agent_id: &str) -> AppResult<&'static crate::agents::Provider> {
    provider(agent_id).ok_or_else(|| AppError::NotFound(format!("agent '{agent_id}'")))
}

/// Whether the agent's CLI says the user is signed in (`unknown` when it cannot tell).
#[tauri::command]
pub async fn agent_login_status(agent_id: String) -> AppResult<LoginState> {
    Ok(agent_login::status(known(&agent_id)?).await)
}

/// Runs the agent CLI's browser sign-in and returns its status afterwards.
#[tauri::command]
pub async fn agent_sign_in(
    control: State<'_, SignInControl>,
    agent_id: String,
) -> AppResult<LoginState> {
    let provider = known(&agent_id)?;
    let cancel = Arc::new(Notify::new());
    control.begin(cancel.clone())?;
    let result = agent_login::sign_in(provider, cancel, SIGN_IN_LIMIT).await;
    control.end();
    result?;
    Ok(agent_login::status(provider).await)
}
