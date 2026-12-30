//! One project per window. This remembers which window shows which project, so opening a project focuses its
//! window or opens a new one instead of replacing what another window shows.

use std::collections::HashMap;
use std::sync::Mutex;

use serde::Serialize;

use crate::error::{AppError, AppResult};

/// What a window shows (`WindowProject` in src/features/workspace/api/windows.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct WindowProject {
    pub project_id: String,
    pub folder_path: Option<String>,
    /// The window was opened to create a workspace.
    pub new_workspace: bool,
}

/// Where a project the user chose should appear.
#[derive(Debug, PartialEq, Eq)]
pub enum Placement {
    /// In the window that asked: it was free, or shows this project already.
    Here,
    /// The window with this label already shows it.
    Existing(String),
    /// A new window with this label.
    New(String),
}

#[derive(Default)]
struct Bindings {
    by_label: HashMap<String, WindowProject>,
    opened: u32,
}

#[derive(Default)]
pub struct ProjectWindows(Mutex<Bindings>);

impl ProjectWindows {
    fn lock(&self) -> AppResult<std::sync::MutexGuard<'_, Bindings>> {
        self.0
            .lock()
            .map_err(|_| AppError::Internal("window registry lock poisoned".into()))
    }

    /// Decides where `project` goes when `caller` asks for it, and records it.
    pub fn place(&self, caller: &str, project: WindowProject) -> AppResult<Placement> {
        let mut bindings = self.lock()?;
        let existing = bindings
            .by_label
            .iter()
            .find(|(_, shown)| shown.project_id == project.project_id)
            .map(|(label, _)| label.clone());
        if let Some(label) = existing {
            return Ok(if label == caller {
                Placement::Here
            } else {
                Placement::Existing(label)
            });
        }
        if !bindings.by_label.contains_key(caller) {
            bindings.by_label.insert(caller.to_owned(), project);
            return Ok(Placement::Here);
        }
        bindings.opened += 1;
        let label = format!("project-{}", bindings.opened);
        bindings.by_label.insert(label.clone(), project);
        Ok(Placement::New(label))
    }

    pub fn shown_in(&self, label: &str) -> AppResult<Option<WindowProject>> {
        Ok(self.lock()?.by_label.get(label).cloned())
    }

    /// The window shows no project any more (it was closed, or its project was).
    pub fn release(&self, label: &str) -> AppResult<Option<WindowProject>> {
        Ok(self.lock()?.by_label.remove(label))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn project(id: &str) -> WindowProject {
        WindowProject {
            project_id: id.into(),
            folder_path: None,
            new_workspace: false,
        }
    }

    #[test]
    fn a_free_window_takes_the_project_and_the_next_one_gets_its_own() {
        let windows = ProjectWindows::default();
        assert_eq!(
            windows.place("main", project("a")).unwrap(),
            Placement::Here
        );
        assert_eq!(
            windows.place("main", project("a")).unwrap(),
            Placement::Here
        );
        let second = windows.place("main", project("b")).unwrap();
        assert_eq!(second, Placement::New("project-1".into()));
        assert_eq!(
            windows.place("main", project("b")).unwrap(),
            Placement::Existing("project-1".into())
        );
        windows.release("main").unwrap();
        assert_eq!(
            windows.place("main", project("c")).unwrap(),
            Placement::Here
        );
    }
}
