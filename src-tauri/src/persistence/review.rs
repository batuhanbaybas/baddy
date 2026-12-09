//! A workspace's review: `<project>/.baddy/reviews/<sessionId>.json`. The comments are opaque JSON here; the
//! frontend owns and validates their shape.

use std::path::{Path, PathBuf};

use serde::{Deserialize, Serialize};
use serde_json::Value;

use super::store::{FORMAT_VERSION, read_versioned, write_atomic};
use crate::error::{AppError, AppResult};

/// One review round of a workspace (`ReviewSession` in src/shared/types/review.ts). The comments are
/// kept as the JSON the frontend wrote: their shape is owned and validated there.
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReviewSession {
    pub id: String,
    pub workspace_root: String,
    pub base_ref: String,
    pub created_at: String,
    pub comments: Vec<Value>,
}

/// `.baddy/reviews/<id>.json` (`ReviewFileV1`).
#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ReviewFile {
    pub version: u32,
    pub session: ReviewSession,
}

/// A session id becomes a file name, so it may only hold letters, digits, `-` and `_`.
pub fn ensure_session_id(id: &str) -> AppResult<()> {
    let valid = !id.is_empty()
        && id.len() <= 64
        && id
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_');
    if valid {
        Ok(())
    } else {
        Err(AppError::InvalidInput(format!("session id {id:?}")))
    }
}

fn review_path(root: &Path, session_id: &str) -> AppResult<PathBuf> {
    ensure_session_id(session_id)?;
    Ok(root
        .join(".baddy")
        .join("reviews")
        .join(format!("{session_id}.json")))
}

pub fn read_review(root: &Path, session_id: &str) -> AppResult<Option<ReviewFile>> {
    read_versioned(&review_path(root, session_id)?, |file: &ReviewFile| {
        file.version
    })
}

/// Saves a review. `.baddy/` gets its own `.gitignore` (`*`) the first time, so it never shows up as
/// an agent change or pollutes the user's `git status`; the user's own `.gitignore` is not touched.
pub fn write_review(root: &Path, session_id: &str, file: &ReviewFile) -> AppResult<()> {
    let path = review_path(root, session_id)?;
    if file.version != FORMAT_VERSION || file.session.id != session_id {
        return Err(AppError::InvalidInput(
            "review does not match its session".into(),
        ));
    }
    let ignore = root.join(".baddy").join(".gitignore");
    if !ignore.exists() {
        write_atomic(&ignore, b"*\n")?;
    }
    write_atomic(
        &path,
        &serde_json::to_vec_pretty(file).map_err(|e| AppError::Internal(e.to_string()))?,
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    fn review(id: &str) -> ReviewFile {
        ReviewFile {
            version: FORMAT_VERSION,
            session: ReviewSession {
                id: id.into(),
                workspace_root: "/demo".into(),
                base_ref: "HEAD".into(),
                created_at: "2026-12-09T10:00:00.000Z".into(),
                comments: vec![serde_json::json!({ "id": "c1", "body": "why?" })],
            },
        }
    }

    #[test]
    fn review_round_trips_and_leaves_no_temporary_file() {
        let dir = tempfile::tempdir().unwrap();
        assert_eq!(read_review(dir.path(), "w1").unwrap(), None);
        write_review(dir.path(), "w1", &review("w1")).unwrap();
        assert_eq!(read_review(dir.path(), "w1").unwrap(), Some(review("w1")));
        let names: Vec<_> = std::fs::read_dir(dir.path().join(".baddy").join("reviews"))
            .unwrap()
            .map(|e| e.unwrap().file_name().to_string_lossy().into_owned())
            .collect();
        assert_eq!(names, ["w1.json"]);
    }

    #[test]
    fn baddy_folder_ignores_itself_without_touching_the_project_gitignore() {
        let dir = tempfile::tempdir().unwrap();
        std::fs::write(dir.path().join(".gitignore"), "target/\n").unwrap();
        write_review(dir.path(), "w1", &review("w1")).unwrap();
        assert_eq!(
            std::fs::read_to_string(dir.path().join(".baddy").join(".gitignore")).unwrap(),
            "*\n"
        );
        assert_eq!(
            std::fs::read_to_string(dir.path().join(".gitignore")).unwrap(),
            "target/\n"
        );
    }

    #[test]
    fn session_ids_cannot_leave_the_reviews_folder() {
        let dir = tempfile::tempdir().unwrap();
        for id in ["", "../x", "a/b", "a.b", &"x".repeat(65)] {
            assert_eq!(
                read_review(dir.path(), id).unwrap_err().kind(),
                "invalidInput",
                "{id:?}"
            );
        }
        assert_eq!(
            write_review(dir.path(), "w1", &review("w2"))
                .unwrap_err()
                .kind(),
            "invalidInput"
        );
    }
}
