//! `state.json` in the app data folder: projects, workspaces, the active workspace, open file tabs and the
//! files marked as reviewed.

use std::collections::BTreeMap;
use std::path::Path;

use serde::{Deserialize, Serialize};

use super::store::{FORMAT_VERSION, read_versioned, write_atomic};
use crate::error::{AppError, AppResult};
use crate::projects::LocalProject;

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
    /// Files the user marked as reviewed, per workspace id: project-relative path → a fingerprint of the change
    /// when it was marked, so a file that changed again is noticed. Missing in files written before this existed.
    #[serde(default)]
    pub reviewed: BTreeMap<String, BTreeMap<String, String>>,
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
            reviewed: BTreeMap::from([(
                "w1".to_owned(),
                BTreeMap::from([("src/a.ts".to_owned(), "modified:3:1".to_owned())]),
            )]),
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
        assert_eq!(json["reviewed"]["w1"]["src/a.ts"], "modified:3:1");
    }

    #[test]
    fn a_file_written_before_reviewed_marks_existed_still_loads() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("state.json");
        std::fs::write(
            &path,
            r#"{"version":1,"projects":[],"workspaces":[],"activeWorkspaceId":null,"openFiles":{}}"#,
        )
        .unwrap();
        assert!(read_app_state(&path).unwrap().unwrap().reviewed.is_empty());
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
