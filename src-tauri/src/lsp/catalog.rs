//! The language servers baddy knows: a few built-in presets and the ones the user added in Settings.
//! The webview never sends a command to run: it names a server by id, and only servers listed here (and
//! turned on by the user) can be started.

use std::path::PathBuf;

use serde::{Deserialize, Serialize};

use super::presets::presets;
use crate::error::{AppError, AppResult};
use crate::executables::find_executable;

/// One language a server handles: the LSP language id and the file extensions (no dot) it applies to.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ServerLanguage {
    pub id: String,
    pub extensions: Vec<String>,
}

/// A language server (`LanguageServer` in src/shared/types/lsp.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct LanguageServer {
    pub id: String,
    pub name: String,
    /// The program to run (a name looked up like the agent CLIs, or a path).
    pub command: String,
    pub args: Vec<String>,
    pub languages: Vec<ServerLanguage>,
    /// How to install it, shown while it is not found. Only presets have one.
    #[serde(default)]
    pub install_hint: Option<String>,
}

/// A server as the Settings page shows it (`LanguageServerEntry` in src/shared/types/lsp.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ServerEntry {
    pub server: LanguageServer,
    /// `true` for a preset, `false` for one the user added.
    pub builtin: bool,
    /// The user allowed this server to run on their projects.
    pub enabled: bool,
    /// The program was found on this computer.
    pub installed: bool,
}

/// Checks a server the user typed in: an id of letters, digits, `-` or `_` that no preset uses, a name, a
/// command and at least one language with plain extensions.
pub fn validate_custom(server: &LanguageServer) -> AppResult<()> {
    let bad = |what: &str| Err(AppError::InvalidInput(format!("language server: {what}")));
    let plain = |text: &str| {
        !text.is_empty()
            && text
                .chars()
                .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_')
    };
    if !plain(&server.id) {
        return bad("the id needs letters, digits, - or _");
    }
    if presets().iter().any(|preset| preset.id == server.id) {
        return bad("that id belongs to a built-in server");
    }
    if server.name.trim().is_empty() {
        return bad("the name is empty");
    }
    if server.command.trim().is_empty() || server.command.contains('\0') {
        return bad("the command is empty");
    }
    if server.languages.is_empty() {
        return bad("add at least one language");
    }
    for language in &server.languages {
        if !plain(&language.id) || language.extensions.is_empty() {
            return bad("every language needs an id and extensions");
        }
        if !language.extensions.iter().all(|ext| plain(ext)) {
            return bad("extensions are written without a dot, like ts");
        }
    }
    Ok(())
}

/// Whether the server's program exists on this computer.
pub fn is_installed(server: &LanguageServer, dirs: &[PathBuf]) -> bool {
    find_executable(&server.command, dirs).is_some()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn custom() -> LanguageServer {
        LanguageServer {
            id: "ruby".into(),
            name: "Ruby".into(),
            command: "solargraph".into(),
            args: vec!["stdio".into()],
            languages: vec![ServerLanguage {
                id: "ruby".into(),
                extensions: vec!["rb".into()],
            }],
            install_hint: None,
        }
    }

    #[test]
    fn presets_are_valid_apart_from_owning_their_ids() {
        for preset in presets() {
            assert!(!preset.languages.is_empty(), "{}", preset.id);
            assert!(validate_custom(&preset).is_err(), "{}", preset.id);
        }
    }

    #[test]
    fn a_reasonable_custom_server_passes_and_odd_ones_do_not() {
        assert!(validate_custom(&custom()).is_ok());
        for broken in [
            LanguageServer {
                id: "a b".into(),
                ..custom()
            },
            LanguageServer {
                id: "rust".into(),
                ..custom()
            },
            LanguageServer {
                name: " ".into(),
                ..custom()
            },
            LanguageServer {
                command: String::new(),
                ..custom()
            },
            LanguageServer {
                languages: vec![],
                ..custom()
            },
            LanguageServer {
                languages: vec![ServerLanguage {
                    id: "ruby".into(),
                    extensions: vec![".rb".into()],
                }],
                ..custom()
            },
        ] {
            assert_eq!(validate_custom(&broken).unwrap_err().kind(), "invalidInput");
        }
    }
}
