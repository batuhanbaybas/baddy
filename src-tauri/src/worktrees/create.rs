//! Creating a workspace's worktree: its own folder on its own branch, from the project's current commit.

use std::path::Path;

use super::git::{branch_exists, git};
use super::naming::{BRANCH_PREFIX, candidate, slug};
use super::types::WorkspaceFolder;
use crate::error::{AppError, AppResult};
use crate::projects::folder_name;

/// Creates a worktree for a new workspace under `<worktrees_dir>/<project>/<name>` on a new branch
/// `baddy/<name>`, starting at the project's current commit. The project's own folder is not touched.
pub fn create_worktree(
    project_root: &Path,
    worktrees_dir: &Path,
    workspace_name: &str,
) -> AppResult<WorkspaceFolder> {
    if git(project_root, &["rev-parse", "--verify", "--quiet", "HEAD"]).is_err() {
        return Err(AppError::InvalidInput(
            "the project has no commits yet; make a first commit, then create the workspace".into(),
        ));
    }
    let parent = worktrees_dir.join(slug(&folder_name(project_root)));
    std::fs::create_dir_all(&parent)?;

    let base = slug(workspace_name);
    let (path, branch) = (1..)
        .map(|n| {
            let name = candidate(&base, n);
            (parent.join(&name), format!("{BRANCH_PREFIX}{name}"))
        })
        .find(|(path, branch)| !path.exists() && !branch_exists(project_root, branch))
        .ok_or_else(|| AppError::Internal("no free workspace name".into()))?;

    let base_branch = git(project_root, &["branch", "--show-current"])
        .ok()
        .filter(|name| !name.is_empty());
    let path_text = path.to_string_lossy();
    git(
        project_root,
        &[
            "worktree", "add", "--quiet", "-b", &branch, &path_text, "HEAD",
        ],
    )?;

    Ok(WorkspaceFolder {
        path: path.canonicalize()?.display().to_string(),
        branch,
        base_branch,
    })
}

#[cfg(test)]
mod tests {
    use std::fs;
    use std::path::PathBuf;

    use super::super::test_support::{repository, run};
    use super::*;

    #[test]
    fn creates_a_worktree_on_a_new_branch_from_the_current_commit() {
        let (_dir, root, worktrees) = repository();
        let folder = create_worktree(&root, &worktrees, "Lisbon").unwrap();

        assert_eq!(folder.branch, "baddy/lisbon");
        assert_eq!(folder.base_branch.as_deref(), Some("main"));
        let path = PathBuf::from(&folder.path);
        assert_eq!(
            path,
            worktrees
                .join("landing-page/lisbon")
                .canonicalize()
                .unwrap()
        );
        assert_eq!(
            fs::read_to_string(path.join("index.html")).unwrap(),
            "<h1>hi</h1>\n"
        );
        assert_eq!(
            git(&path, &["branch", "--show-current"]).unwrap(),
            "baddy/lisbon"
        );
        // The project's own folder stays on its branch.
        assert_eq!(git(&root, &["branch", "--show-current"]).unwrap(), "main");
    }

    #[test]
    fn a_taken_name_gets_a_number() {
        let (_dir, root, worktrees) = repository();
        create_worktree(&root, &worktrees, "lisbon").unwrap();
        let second = create_worktree(&root, &worktrees, "lisbon").unwrap();
        assert_eq!(second.branch, "baddy/lisbon-2");
        assert!(second.path.ends_with("lisbon-2"));
    }

    #[test]
    fn a_project_without_commits_is_refused() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().canonicalize().unwrap();
        run(&root, &["init", "-q"]);
        let error = create_worktree(&root, &root.join("worktrees"), "lisbon").unwrap_err();
        assert_eq!(error.kind(), "invalidInput");
    }
}
