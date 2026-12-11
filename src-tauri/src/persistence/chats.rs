//! A workspace's chats with the agent: `<project>/.baddy/chats/<workspaceId>.json`. The chats are opaque JSON
//! here (their entries are the conversation the frontend shows); the frontend owns and validates their shape.

use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};
use serde_json::Value;

use super::review::ensure_session_id;
use super::store::{FORMAT_VERSION, ensure_baddy_ignore, read_versioned, write_atomic};
use crate::error::{AppError, AppResult};

/// `.baddy/chats/<workspaceId>.json` (`ChatsFileV1` in src/shared/types/chat.ts).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ChatsFile {
    pub version: u32,
    pub workspace_id: String,
    /// The chat that was open when the file was saved.
    pub active_chat_id: Option<String>,
    pub chats: Vec<Value>,
}

fn chats_path(root: &Path, workspace_id: &str) -> AppResult<PathBuf> {
    ensure_session_id(workspace_id)?;
    Ok(root
        .join(".baddy")
        .join("chats")
        .join(format!("{workspace_id}.json")))
}

pub fn read_chats(root: &Path, workspace_id: &str) -> AppResult<Option<ChatsFile>> {
    read_versioned(&chats_path(root, workspace_id)?, |file: &ChatsFile| {
        file.version
    })
}

pub fn write_chats(root: &Path, workspace_id: &str, file: &ChatsFile) -> AppResult<()> {
    let path = chats_path(root, workspace_id)?;
    if file.version != FORMAT_VERSION || file.workspace_id != workspace_id {
        return Err(AppError::InvalidInput(
            "chats do not match their workspace".into(),
        ));
    }
    ensure_baddy_ignore(root)?;
    write_atomic(
        &path,
        &serde_json::to_vec_pretty(file).map_err(|e| AppError::Internal(e.to_string()))?,
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    fn file(workspace_id: &str) -> ChatsFile {
        ChatsFile {
            version: FORMAT_VERSION,
            workspace_id: workspace_id.into(),
            active_chat_id: Some("c1".into()),
            chats: vec![serde_json::json!({ "id": "c1", "title": "Fix the login" })],
        }
    }

    #[test]
    fn chats_round_trip_inside_the_baddy_folder() {
        let dir = tempfile::tempdir().unwrap();
        assert_eq!(read_chats(dir.path(), "w1").unwrap(), None);
        write_chats(dir.path(), "w1", &file("w1")).unwrap();
        assert_eq!(read_chats(dir.path(), "w1").unwrap(), Some(file("w1")));
        assert!(dir.path().join(".baddy/chats/w1.json").is_file());
        assert!(dir.path().join(".baddy/.gitignore").is_file());
    }

    #[test]
    fn workspace_ids_cannot_leave_the_chats_folder_or_mismatch() {
        let dir = tempfile::tempdir().unwrap();
        for id in ["", "../x", "a/b", "a.b"] {
            assert_eq!(
                read_chats(dir.path(), id).unwrap_err().kind(),
                "invalidInput",
                "{id:?}"
            );
        }
        assert_eq!(
            write_chats(dir.path(), "w1", &file("w2"))
                .unwrap_err()
                .kind(),
            "invalidInput"
        );
    }
}
