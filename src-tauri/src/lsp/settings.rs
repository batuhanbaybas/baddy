//! `language_servers.json` in the app data folder: which servers the user turned on and the ones they added.
//! Commands to run only ever come from here or from the built-in presets, never from a project.

use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};

use super::catalog::{LanguageServer, ServerEntry, is_installed, validate_custom};
use super::presets::presets;
use crate::error::AppResult;
use crate::persistence::{FORMAT_VERSION, read_versioned, write_atomic};

/// What is saved (`LanguageServerSettings` in src/shared/types/lsp.ts, without the version).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LspSettingsFile {
    pub version: u32,
    /// Ids of the servers the user allowed to run.
    pub enabled: Vec<String>,
    /// Servers the user added.
    pub custom: Vec<LanguageServer>,
}

impl Default for LspSettingsFile {
    fn default() -> Self {
        Self {
            version: FORMAT_VERSION,
            enabled: Vec::new(),
            custom: Vec::new(),
        }
    }
}

/// The saved settings; nothing is turned on before the user saves some.
pub fn read_settings(path: &Path) -> AppResult<LspSettingsFile> {
    Ok(read_versioned(path, |file: &LspSettingsFile| file.version)?.unwrap_or_default())
}

/// Saves the settings after checking every custom server and dropping ids that name no server.
pub fn write_settings(path: &Path, settings: &LspSettingsFile) -> AppResult<()> {
    for server in &settings.custom {
        validate_custom(server)?;
    }
    let known: Vec<String> = presets()
        .into_iter()
        .chain(settings.custom.iter().cloned())
        .map(|server| server.id)
        .collect();
    let enabled = settings
        .enabled
        .iter()
        .filter(|id| known.contains(id))
        .cloned()
        .collect();
    let clean = LspSettingsFile {
        version: FORMAT_VERSION,
        enabled,
        custom: settings.custom.clone(),
    };
    write_atomic(
        path,
        &serde_json::to_vec_pretty(&clean)
            .map_err(|e| crate::error::AppError::Internal(e.to_string()))?,
    )
}

/// Every known server with whether it is turned on and installed.
pub fn entries(settings: &LspSettingsFile, dirs: &[PathBuf]) -> Vec<ServerEntry> {
    let builtin = presets().into_iter().map(|server| (server, true));
    let added = settings
        .custom
        .iter()
        .cloned()
        .map(|server| (server, false));
    builtin
        .chain(added)
        .map(|(server, builtin)| ServerEntry {
            enabled: settings.enabled.contains(&server.id),
            installed: is_installed(&server, dirs),
            server,
            builtin,
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::lsp::catalog::ServerLanguage;

    fn ruby() -> LanguageServer {
        LanguageServer {
            id: "ruby".into(),
            name: "Ruby".into(),
            command: "solargraph".into(),
            args: vec![],
            languages: vec![ServerLanguage {
                id: "ruby".into(),
                extensions: vec!["rb".into()],
            }],
            install_hint: None,
        }
    }

    #[test]
    fn nothing_is_on_before_the_first_save() {
        let dir = tempfile::tempdir().unwrap();
        let settings = read_settings(&dir.path().join("language_servers.json")).unwrap();
        assert!(entries(&settings, &[]).iter().all(|entry| !entry.enabled));
    }

    #[test]
    fn settings_round_trip_and_unknown_ids_are_dropped() {
        let path = tempfile::tempdir()
            .unwrap()
            .keep()
            .join("language_servers.json");
        let settings = LspSettingsFile {
            enabled: vec!["rust".into(), "ruby".into(), "ghost".into()],
            custom: vec![ruby()],
            ..LspSettingsFile::default()
        };
        write_settings(&path, &settings).unwrap();
        let saved = read_settings(&path).unwrap();
        assert_eq!(saved.enabled, vec!["rust".to_owned(), "ruby".to_owned()]);
        assert_eq!(saved.custom, vec![ruby()]);
        let listed = entries(&saved, &[]);
        assert_eq!(listed.len(), 5);
        assert!(
            listed
                .iter()
                .find(|e| e.server.id == "ruby")
                .is_some_and(|e| !e.builtin && e.enabled)
        );
    }

    #[test]
    fn a_bad_custom_server_is_refused_and_nothing_is_written() {
        let path = tempfile::tempdir()
            .unwrap()
            .keep()
            .join("language_servers.json");
        let settings = LspSettingsFile {
            custom: vec![LanguageServer {
                command: String::new(),
                ..ruby()
            }],
            ..LspSettingsFile::default()
        };
        assert_eq!(
            write_settings(&path, &settings).unwrap_err().kind(),
            "invalidInput"
        );
        assert!(!path.exists());
    }
}
