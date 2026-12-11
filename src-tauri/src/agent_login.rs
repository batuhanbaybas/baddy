//! The agent CLIs' own sign-in, run for the user from the Agents page (Codex, Copilot, Cursor). Like Claude's,
//! the CLI opens the browser and stores the login itself; baddy never sees a password or token.

use std::sync::Arc;
use std::time::Duration;

use serde::Serialize;
use tokio::sync::Notify;

use crate::agents::{Provider, SignIn};
use crate::claude_account::run;
use crate::error::{AppError, AppResult};
use crate::executables::{find_executable, search_dirs};

const STATUS_LIMIT: Duration = Duration::from_secs(15);

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum LoginState {
    SignedIn,
    SignedOut,
    /// The CLI has no status command, or it could not be run.
    Unknown,
}

fn cli_of(provider: &Provider) -> Option<crate::agents::CliLogin> {
    match provider.sign_in {
        SignIn::Terminal { cli, .. } => Some(cli),
        SignIn::ClaudeAccount => None,
    }
}

/// Whether the CLI says the user is signed in (exit code 0 of its status command).
pub async fn status(provider: &Provider) -> LoginState {
    let Some(cli) = cli_of(provider) else {
        return LoginState::Unknown;
    };
    let (Some(args), Some(program)) = (cli.status, find_executable(cli.program, &search_dirs()))
    else {
        return LoginState::Unknown;
    };
    match run(&program, args, STATUS_LIMIT).await {
        Ok(output) if output.status.success() => LoginState::SignedIn,
        Ok(_) => LoginState::SignedOut,
        Err(_) => LoginState::Unknown,
    }
}

/// Runs the CLI's browser sign-in; returns when the user finished, `cancel` fired (not an error) or `limit` passed.
pub async fn sign_in(provider: &Provider, cancel: Arc<Notify>, limit: Duration) -> AppResult<()> {
    let cli = cli_of(provider)
        .and_then(|cli| cli.login.map(|args| (cli, args)))
        .ok_or_else(|| {
            AppError::InvalidInput(format!("{} signs in from a terminal", provider.name))
        })?;
    let (cli, args) = cli;
    let program = find_executable(cli.program, &search_dirs()).ok_or_else(|| {
        AppError::NotFound(format!("the {} program is not installed", cli.program))
    })?;
    tokio::select! {
        output = run(&program, args, limit) => {
            let output = output?;
            if output.status.success() {
                Ok(())
            } else {
                let text = String::from_utf8_lossy(&output.stderr);
                let last = text.lines().rev().find(|line| !line.trim().is_empty()).unwrap_or("it did not complete");
                Err(AppError::Internal(format!("Signing in failed: {last}")))
            }
        }
        () = cancel.notified() => Ok(()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::agents::provider;

    #[tokio::test]
    async fn claude_and_terminal_only_agents_have_nothing_to_run() {
        assert_eq!(
            status(provider("claude-code").unwrap()).await,
            LoginState::Unknown
        );
        assert_eq!(
            status(provider("gemini-cli").unwrap()).await,
            LoginState::Unknown
        );
        let cancel = Arc::new(Notify::new());
        let error = sign_in(
            provider("opencode").unwrap(),
            cancel,
            Duration::from_secs(1),
        )
        .await;
        assert_eq!(error.unwrap_err().kind(), "invalidInput");
    }
}
