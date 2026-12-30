//! The user's rules for the agent, kept in the app data folder.

use std::path::PathBuf;

use tauri::{AppHandle, Manager};

use crate::error::{AppError, AppResult};
use crate::persistence::{RulesFile, instructions_for, read_rules, write_rules};

fn rules_path(app: &AppHandle) -> AppResult<PathBuf> {
    let folder = app
        .path()
        .app_data_dir()
        .map_err(|error| AppError::Internal(error.to_string()))?;
    Ok(folder.join("rules.json"))
}

/// What a new agent session in `project_path` is told on top of its own instructions.
pub(super) fn instructions(app: &AppHandle, project_path: &str) -> AppResult<Option<String>> {
    let file = read_rules(&rules_path(app)?)?;
    Ok(file.and_then(|file| instructions_for(&file, project_path)))
}

/// The saved rules, or `None` when there are none yet.
#[tauri::command]
pub async fn load_rules(app: AppHandle) -> AppResult<Option<RulesFile>> {
    read_rules(&rules_path(&app)?)
}

/// Replaces the saved rules.
#[tauri::command]
pub async fn save_rules(app: AppHandle, rules: RulesFile) -> AppResult<()> {
    write_rules(&rules_path(&app)?, &rules)
}
