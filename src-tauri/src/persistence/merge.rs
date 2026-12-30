//! Saving the app state from several windows: each one only applies what it changed since it last read the file,
//! so one window never undoes what another did.

use std::collections::{BTreeMap, HashSet};

use super::app_state::AppStateFile;

/// `disk` with the changes from `base` (what the window last saw) to `mine` (what it has now) applied.
pub fn merge_app_state(
    disk: AppStateFile,
    base: &AppStateFile,
    mine: AppStateFile,
) -> AppStateFile {
    let projects = merge_list(disk.projects, &base.projects, mine.projects, |p| &p.id);
    let known: HashSet<String> = projects.iter().map(|p| p.id.clone()).collect();
    let mut workspaces = merge_list(disk.workspaces, &base.workspaces, mine.workspaces, |w| {
        &w.id
    });
    workspaces.retain(|w| known.contains(&w.project_id));
    let alive: HashSet<String> = workspaces.iter().map(|w| w.id.clone()).collect();
    let active = if mine.active_workspace_id != base.active_workspace_id {
        mine.active_workspace_id
    } else {
        disk.active_workspace_id
    };
    let mut open_files = merge_map(disk.open_files, &base.open_files, mine.open_files);
    open_files.retain(|id, _| alive.contains(id));
    let mut reviewed = merge_map(disk.reviewed, &base.reviewed, mine.reviewed);
    reviewed.retain(|id, _| alive.contains(id));
    AppStateFile {
        version: mine.version,
        projects,
        workspaces,
        active_workspace_id: active.filter(|id| alive.contains(id)),
        open_files,
        reviewed,
    }
}

fn merge_list<T: PartialEq>(
    mut disk: Vec<T>,
    base: &[T],
    mine: Vec<T>,
    id: fn(&T) -> &String,
) -> Vec<T> {
    let kept: HashSet<&String> = mine.iter().map(id).collect();
    disk.retain(|item| kept.contains(id(item)) || !base.iter().any(|b| id(b) == id(item)));
    for item in mine {
        if base.contains(&item) {
            continue;
        }
        match disk.iter().position(|d| id(d) == id(&item)) {
            Some(index) => disk[index] = item,
            None => disk.push(item),
        }
    }
    disk
}

fn merge_map<V: PartialEq>(
    mut disk: BTreeMap<String, V>,
    base: &BTreeMap<String, V>,
    mine: BTreeMap<String, V>,
) -> BTreeMap<String, V> {
    disk.retain(|key, _| mine.contains_key(key) || !base.contains_key(key));
    for (key, value) in mine {
        if base.get(&key) != Some(&value) {
            disk.insert(key, value);
        }
    }
    disk
}

#[cfg(test)]
mod tests {
    use super::super::app_state::{StoredProject, StoredWorkspace};
    use super::*;

    fn state(ids: &[&str], active: Option<&str>) -> AppStateFile {
        AppStateFile {
            version: 1,
            projects: ids
                .iter()
                .map(|id| StoredProject {
                    id: (*id).into(),
                    name: (*id).into(),
                    source: "local".into(),
                    folder: None,
                })
                .collect(),
            workspaces: ids
                .iter()
                .map(|id| StoredWorkspace {
                    id: format!("w{id}"),
                    project_id: (*id).into(),
                    name: "task".into(),
                })
                .collect(),
            active_workspace_id: active.map(str::to_owned),
            open_files: BTreeMap::new(),
            reviewed: BTreeMap::new(),
        }
    }

    fn ids(state: &AppStateFile) -> Vec<&str> {
        state.projects.iter().map(|p| p.id.as_str()).collect()
    }

    #[test]
    fn keeps_what_another_window_added_and_applies_my_additions_and_removals() {
        // Another window added "c"; this one removed "a" and added "d".
        let disk = state(&["a", "b", "c"], Some("wc"));
        let base = state(&["a", "b"], Some("wa"));
        let mine = state(&["b", "d"], Some("wa"));
        let merged = merge_app_state(disk, &base, mine);
        assert_eq!(ids(&merged), ["b", "c", "d"]);
        // Not changed here, so the other window's choice stands.
        assert_eq!(merged.active_workspace_id.as_deref(), Some("wc"));
    }

    #[test]
    fn does_not_bring_back_what_another_window_removed() {
        let disk = state(&["b"], None);
        let both = state(&["a", "b"], None);
        let merged = merge_app_state(disk, &both, both.clone());
        assert_eq!(ids(&merged), ["b"]);
    }
}
