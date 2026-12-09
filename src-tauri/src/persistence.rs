//! What survives a restart: the app's own state (projects, workspaces, open files; in the app data
//! folder) and each workspace's review (comments; in `<project>/.baddy/reviews/`). Both are versioned JSON,
//! written atomically (temporary file + rename). Pure file logic lives here; the commands are in
//! `commands/persistence.rs`.

use std::collections::BTreeMap;
use std::path::Path;
use std::sync::atomic::{AtomicU64, Ordering};

use serde::{Deserialize, Serialize};
use serde_json::Value;

use crate::error::{AppError, AppResult};
use crate::projects::LocalProject;

/// Current format of both files. Bump it with a migration when a shape changes.
pub const FORMAT_VERSION: u32 = 1;

/// A project as the frontend keeps it (`StoredProject` in src/features/workspace/lib/appState.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StoredProject {
    pub id: String,
    pub name: String,
    pub source: String,
    pub folder: Option<LocalProject>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct StoredWorkspace {
    pub id: String,
    pub project_id: String,
    pub name: String,
}

/// `state.json` in the app data folder.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct AppStateFile {
    pub version: u32,
    pub projects: Vec<StoredProject>,
    pub workspaces: Vec<StoredWorkspace>,
    pub active_workspace_id: Option<String>,
    /// Open file tabs (project-relative paths, in tab order) per workspace id.
    pub open_files: BTreeMap<String, Vec<String>>,
}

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

/// Reads `path`; `None` when it does not exist. A file written by a newer version is refused
/// (`unsupported`) instead of being overwritten later; an unreadable one is set aside as `*.corrupt`.
fn read_versioned<T: for<'de> Deserialize<'de>>(
    path: &Path,
    version_of: fn(&T) -> u32,
) -> AppResult<Option<T>> {
    let bytes = match std::fs::read(path) {
        Ok(bytes) => bytes,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => return Ok(None),
        Err(error) => return Err(error.into()),
    };
    let Ok(value) = serde_json::from_slice::<T>(&bytes) else {
        let mut aside = path.as_os_str().to_owned();
        aside.push(".corrupt");
        std::fs::rename(path, aside)?;
        return Ok(None);
    };
    if version_of(&value) != FORMAT_VERSION {
        return Err(AppError::Unsupported(format!(
            "{} was written by a different version of baddy",
            path.display()
        )));
    }
    Ok(Some(value))
}

/// Writes `bytes` to `path` through a temporary file in the same folder, creating the folder if needed.
fn write_atomic(path: &Path, bytes: &[u8]) -> AppResult<()> {
    let folder = path
        .parent()
        .ok_or_else(|| AppError::InvalidPath(path.display().to_string()))?;
    std::fs::create_dir_all(folder)?;
    let name = path.file_name().unwrap_or_default().to_string_lossy();
    // Unique per call: commands run in parallel, and two saves sharing one temporary file would
    // rename it from under each other (`No such file or directory`).
    static NEXT_TEMP: AtomicU64 = AtomicU64::new(0);
    let temp = folder.join(format!(
        ".{name}.{}-{}.tmp",
        std::process::id(),
        NEXT_TEMP.fetch_add(1, Ordering::Relaxed)
    ));
    let written = std::fs::write(&temp, bytes).and_then(|()| std::fs::rename(&temp, path));
    if let Err(error) = written {
        let _ = std::fs::remove_file(&temp);
        return Err(error.into());
    }
    Ok(())
}

pub fn read_app_state(path: &Path) -> AppResult<Option<AppStateFile>> {
    read_versioned(path, |state: &AppStateFile| state.version)
}

pub fn write_app_state(path: &Path, state: &AppStateFile) -> AppResult<()> {
    if state.version != FORMAT_VERSION {
        return Err(AppError::InvalidInput(format!(
            "state version {}",
            state.version
        )));
    }
    write_atomic(
        path,
        &serde_json::to_vec_pretty(state).map_err(|e| AppError::Internal(e.to_string()))?,
    )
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

fn review_path(root: &Path, session_id: &str) -> AppResult<std::path::PathBuf> {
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

    fn state() -> AppStateFile {
        AppStateFile {
            version: FORMAT_VERSION,
            projects: vec![StoredProject {
                id: "p1".into(),
                name: "demo".into(),
                source: "local".into(),
                folder: None,
            }],
            workspaces: vec![StoredWorkspace {
                id: "w1".into(),
                project_id: "p1".into(),
                name: "task".into(),
            }],
            active_workspace_id: Some("w1".into()),
            open_files: BTreeMap::from([("w1".to_owned(), vec!["src/a.ts".to_owned()])]),
        }
    }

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
    fn app_state_round_trips_and_a_missing_file_is_none() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("data").join("state.json");
        assert_eq!(read_app_state(&path).unwrap(), None);
        write_app_state(&path, &state()).unwrap();
        assert_eq!(read_app_state(&path).unwrap(), Some(state()));
    }

    #[test]
    fn app_state_uses_camel_case_keys() {
        let json = serde_json::to_value(state()).unwrap();
        assert_eq!(json["activeWorkspaceId"], "w1");
        assert_eq!(json["workspaces"][0]["projectId"], "p1");
        assert_eq!(json["openFiles"]["w1"][0], "src/a.ts");
    }

    #[test]
    fn a_corrupt_file_is_set_aside_not_overwritten() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("state.json");
        std::fs::write(&path, "{ not json").unwrap();
        assert_eq!(read_app_state(&path).unwrap(), None);
        assert!(!path.exists());
        assert_eq!(
            std::fs::read_to_string(dir.path().join("state.json.corrupt")).unwrap(),
            "{ not json"
        );
    }

    #[test]
    fn a_file_from_another_version_is_refused_and_kept() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("state.json");
        let mut newer = state();
        newer.version = 2;
        std::fs::write(&path, serde_json::to_vec(&newer).unwrap()).unwrap();
        assert_eq!(read_app_state(&path).unwrap_err().kind(), "unsupported");
        assert!(path.exists());
        assert_eq!(
            write_app_state(&path, &newer).unwrap_err().kind(),
            "invalidInput"
        );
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

    #[test]
    fn concurrent_saves_do_not_trip_over_each_other() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("state.json");
        std::thread::scope(|scope| {
            for _ in 0..8 {
                scope.spawn(|| {
                    for _ in 0..50 {
                        write_app_state(&path, &state()).unwrap();
                    }
                });
            }
        });
        assert_eq!(read_app_state(&path).unwrap(), Some(state()));
    }
}
