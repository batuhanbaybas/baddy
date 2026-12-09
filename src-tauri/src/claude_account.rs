//! The user's own Claude account, through the Claude Code CLI they installed (`claude auth ...`).
//!
//! baddy provides no account and no credentials: signing in runs `claude auth login`, which opens the browser
//! and stores the login in the CLI's own place; baddy only reads the status (`claude auth status --json`) and
//! never sees a password or token. The same login is what the Claude ACP adapter uses later to run the agent.

use std::path::Path;
use std::process::Stdio;
use std::sync::Arc;
use std::time::Duration;

use serde::{Deserialize, Serialize};
use tokio::process::Command;
use tokio::sync::Notify;

use crate::error::{AppError, AppResult};
use crate::executables::{find_executable, search_dirs};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum AccountState {
    /// The `claude` program was not found on this computer.
    NotInstalled,
    SignedOut,
    SignedIn,
}

/// Whose account is used: Claude Pro/Max/Team (`claudeai`) or Anthropic Console API billing (`console`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum SignInMethod {
    Claudeai,
    Console,
}

/// What the UI shows (`ClaudeAccount` in src/shared/types/agent.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClaudeAccount {
    pub state: AccountState,
    pub email: Option<String>,
    /// "Claude Pro", "Claude Max", "Anthropic Console"...
    pub plan: Option<String>,
}

impl ClaudeAccount {
    fn without_login(state: AccountState) -> Self {
        Self {
            state,
            email: None,
            plan: None,
        }
    }
}

const STATUS_LIMIT: Duration = Duration::from_secs(15);
/// The browser step: the user may need to find the right account, so allow a few minutes.
pub const SIGN_IN_LIMIT: Duration = Duration::from_secs(300);

fn plan_label(auth_method: &str, subscription: Option<&str>) -> String {
    if auth_method != "claude.ai" {
        return "Anthropic Console".into();
    }
    match subscription.filter(|name| !name.is_empty()) {
        Some(name) => {
            let mut chars = name.chars();
            let first: String = chars
                .next()
                .map(|c| c.to_uppercase().collect())
                .unwrap_or_default();
            format!("Claude {first}{}", chars.as_str())
        }
        None => "Claude".into(),
    }
}

/// Reads the JSON of `claude auth status --json`. Output that is not that JSON means signed out.
pub fn parse_status(json: &str) -> ClaudeAccount {
    let Ok(value) = serde_json::from_str::<serde_json::Value>(json) else {
        return ClaudeAccount::without_login(AccountState::SignedOut);
    };
    if value.get("loggedIn").and_then(serde_json::Value::as_bool) != Some(true) {
        return ClaudeAccount::without_login(AccountState::SignedOut);
    }
    let text = |key: &str| value.get(key).and_then(serde_json::Value::as_str);
    ClaudeAccount {
        state: AccountState::SignedIn,
        email: text("email").map(str::to_owned),
        plan: Some(plan_label(
            text("authMethod").unwrap_or(""),
            text("subscriptionType"),
        )),
    }
}

fn claude_command(program: &Path, args: &[&str]) -> Command {
    let mut command = Command::new(program);
    command
        .args(args)
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        // Dropping the future (cancel, timeout) must not leave the browser login waiting.
        .kill_on_drop(true);
    if let Ok(path) = std::env::join_paths(search_dirs()) {
        command.env("PATH", path);
    }
    command
}

pub fn claude_program() -> Option<std::path::PathBuf> {
    find_executable("claude", &search_dirs())
}

async fn run(program: &Path, args: &[&str], limit: Duration) -> AppResult<std::process::Output> {
    let child = claude_command(program, args).spawn()?;
    match tokio::time::timeout(limit, child.wait_with_output()).await {
        Ok(output) => Ok(output?),
        Err(_) => Err(AppError::Internal(format!(
            "claude did not finish within {} seconds",
            limit.as_secs()
        ))),
    }
}

/// The current account. A missing program or unreadable output is a state, not an error.
pub async fn status(program: Option<&Path>) -> ClaudeAccount {
    let Some(program) = program else {
        return ClaudeAccount::without_login(AccountState::NotInstalled);
    };
    // The CLI exits with 1 when signed out but still prints the JSON, so the exit code is not checked.
    match run(program, &["auth", "status", "--json"], STATUS_LIMIT).await {
        Ok(output) => parse_status(&String::from_utf8_lossy(&output.stdout)),
        Err(_) => ClaudeAccount::without_login(AccountState::SignedOut),
    }
}

fn failure(output: &std::process::Output, what: &str) -> AppError {
    let text = String::from_utf8_lossy(&output.stderr);
    let last = text
        .lines()
        .rev()
        .find(|line| !line.trim().is_empty())
        .unwrap_or("");
    AppError::Internal(if last.is_empty() {
        format!("{what} did not complete")
    } else {
        format!("{what} failed: {last}")
    })
}

/// Runs `claude auth login`, which opens the browser and returns when the user finished (or gave up).
/// `cancel` stops it early; that is not an error. The caller reads the status afterwards.
pub async fn sign_in(
    program: &Path,
    method: SignInMethod,
    cancel: Arc<Notify>,
    limit: Duration,
) -> AppResult<()> {
    let flag = match method {
        SignInMethod::Claudeai => "--claudeai",
        SignInMethod::Console => "--console",
    };
    let args = ["auth", "login", flag];
    tokio::select! {
        output = run(program, &args, limit) => {
            let output = output?;
            if output.status.success() { Ok(()) } else { Err(failure(&output, "Signing in")) }
        }
        () = cancel.notified() => Ok(()),
    }
}

pub async fn sign_out(program: &Path) -> AppResult<()> {
    let output = run(program, &["auth", "logout"], STATUS_LIMIT).await?;
    if output.status.success() {
        Ok(())
    } else {
        Err(failure(&output, "Signing out"))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_a_signed_in_subscription() {
        let account = parse_status(
            r#"{"loggedIn":true,"authMethod":"claude.ai","email":"a@b.c","subscriptionType":"pro"}"#,
        );
        assert_eq!(account.state, AccountState::SignedIn);
        assert_eq!(account.email.as_deref(), Some("a@b.c"));
        assert_eq!(account.plan.as_deref(), Some("Claude Pro"));
    }

    #[test]
    fn reads_console_and_missing_plans() {
        let console = parse_status(r#"{"loggedIn":true,"authMethod":"console"}"#);
        assert_eq!(console.plan.as_deref(), Some("Anthropic Console"));
        let bare = parse_status(r#"{"loggedIn":true,"authMethod":"claude.ai"}"#);
        assert_eq!(bare.plan.as_deref(), Some("Claude"));
    }

    #[test]
    fn anything_else_is_signed_out() {
        for json in [
            r#"{"loggedIn":false}"#,
            "not json",
            "",
            r#"{"loggedIn":"yes"}"#,
        ] {
            let account = parse_status(json);
            assert_eq!(
                (account.state, account.email),
                (AccountState::SignedOut, None)
            );
        }
    }

    #[test]
    fn serializes_in_camel_case_without_secrets() {
        let json =
            serde_json::to_value(ClaudeAccount::without_login(AccountState::NotInstalled)).unwrap();
        assert_eq!(json["state"], "notInstalled");
        assert!(json["email"].is_null());
    }

    #[cfg(unix)]
    fn script(dir: &Path, body: &str) -> std::path::PathBuf {
        use std::os::unix::fs::PermissionsExt;
        let path = dir.join("claude");
        std::fs::write(&path, format!("#!/bin/sh\n{body}\n")).unwrap();
        std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o755)).unwrap();
        path
    }

    #[cfg(unix)]
    #[tokio::test]
    async fn status_runs_the_program_and_ignores_the_exit_code() {
        let dir = tempfile::tempdir().unwrap();
        let program = script(dir.path(), r#"echo '{"loggedIn":false}'; exit 1"#);
        assert_eq!(status(Some(&program)).await.state, AccountState::SignedOut);
        let program = script(
            dir.path(),
            r#"echo '{"loggedIn":true,"authMethod":"claude.ai","subscriptionType":"max"}'"#,
        );
        assert_eq!(
            status(Some(&program)).await.plan.as_deref(),
            Some("Claude Max")
        );
        assert_eq!(status(None).await.state, AccountState::NotInstalled);
    }

    #[cfg(unix)]
    #[tokio::test]
    async fn sign_in_passes_the_method_and_reports_failures() {
        let dir = tempfile::tempdir().unwrap();
        let program = script(
            dir.path(),
            r#"[ "$1 $2 $3" = "auth login --console" ] || { echo "wrong arguments: $*" >&2; exit 2; }"#,
        );
        let cancel = Arc::new(Notify::new());
        sign_in(
            &program,
            SignInMethod::Console,
            cancel.clone(),
            Duration::from_secs(10),
        )
        .await
        .unwrap();
        let error = sign_in(
            &program,
            SignInMethod::Claudeai,
            cancel,
            Duration::from_secs(10),
        )
        .await
        .unwrap_err();
        assert!(
            error
                .to_string()
                .contains("wrong arguments: auth login --claudeai"),
            "{error}"
        );
    }

    #[cfg(unix)]
    #[tokio::test]
    async fn sign_in_can_be_cancelled_and_times_out() {
        let dir = tempfile::tempdir().unwrap();
        let program = script(dir.path(), "sleep 30");
        let cancel = Arc::new(Notify::new());
        let waiter = cancel.clone();
        let task = tokio::spawn({
            let program = program.clone();
            async move {
                sign_in(
                    &program,
                    SignInMethod::Claudeai,
                    waiter,
                    Duration::from_secs(30),
                )
                .await
            }
        });
        tokio::time::sleep(Duration::from_millis(300)).await;
        cancel.notify_one();
        task.await.unwrap().unwrap();
        let slow = sign_in(
            &program,
            SignInMethod::Claudeai,
            Arc::new(Notify::new()),
            Duration::from_millis(300),
        )
        .await;
        assert!(slow.unwrap_err().to_string().contains("did not finish"));
    }
}
