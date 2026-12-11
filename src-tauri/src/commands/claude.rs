//! Commands for the user's own Claude account: status, sign-in (Claude Code's browser login), cancel, sign-out.
//! baddy provides no account and never sees a password or token (`claude_account.rs` runs the `claude` CLI).

use std::sync::{Arc, Mutex};

use tauri::State;
use tokio::sync::Notify;

use crate::claude_account::{self, ClaudeAccount, SIGN_IN_LIMIT, SignInMethod};
use crate::error::{AppError, AppResult};

/// The one running sign-in, so it can be cancelled and a second one cannot start.
#[derive(Debug, Default)]
pub struct SignInControl {
    running: Mutex<Option<Arc<Notify>>>,
}

impl SignInControl {
    /// Registers the sign-in that is about to wait for the browser; refuses a second one.
    pub fn begin(&self, cancel: Arc<Notify>) -> AppResult<()> {
        let mut running = self
            .running
            .lock()
            .map_err(|_| AppError::Internal("sign-in lock poisoned".into()))?;
        if running.is_some() {
            return Err(AppError::Conflict(
                "a sign-in is already waiting in the browser".into(),
            ));
        }
        *running = Some(cancel);
        Ok(())
    }

    pub fn end(&self) {
        if let Ok(mut running) = self.running.lock() {
            *running = None;
        }
    }
}

/// The user's Claude account: signed in (who and which plan), signed out, or Claude Code not installed.
#[tauri::command]
pub async fn claude_account() -> AppResult<ClaudeAccount> {
    Ok(claude_account::status(claude_account::claude_program().as_deref()).await)
}

/// Signs in with the user's own account: runs `claude auth login`, which opens the browser. Returns the
/// account when the user finished or cancelled. baddy never sees a password or token.
#[tauri::command]
pub async fn claude_sign_in(
    control: State<'_, SignInControl>,
    method: SignInMethod,
) -> AppResult<ClaudeAccount> {
    let program = claude_account::claude_program()
        .ok_or_else(|| AppError::NotFound("Claude Code is not installed".into()))?;
    let cancel = Arc::new(Notify::new());
    control.begin(cancel.clone())?;
    let result = claude_account::sign_in(&program, method, cancel, SIGN_IN_LIMIT).await;
    control.end();
    result?;
    Ok(claude_account::status(Some(&program)).await)
}

/// Stops a sign-in that is waiting for the browser.
#[tauri::command]
pub fn cancel_claude_sign_in(control: State<'_, SignInControl>) -> AppResult<()> {
    let running = control
        .running
        .lock()
        .map_err(|_| AppError::Internal("sign-in lock poisoned".into()))?;
    if let Some(cancel) = running.as_ref() {
        cancel.notify_one();
    }
    Ok(())
}

/// Signs the user out of Claude Code on this computer (`claude auth logout`).
#[tauri::command]
pub async fn claude_sign_out() -> AppResult<ClaudeAccount> {
    let program = claude_account::claude_program()
        .ok_or_else(|| AppError::NotFound("Claude Code is not installed".into()))?;
    claude_account::sign_out(&program).await?;
    Ok(claude_account::status(Some(&program)).await)
}
