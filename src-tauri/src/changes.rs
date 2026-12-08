//! What changed in a project's working tree compared to its last commit (`HEAD`): the agent's
//! uncommitted work. Read-only, through `git2` (libgit2); never runs git commands that write.

use std::path::Path;

use git2::{Delta, DiffFindOptions, DiffOptions, ErrorCode, Patch, Repository, Tree};
use serde::Serialize;

use crate::error::{AppError, AppResult};
use crate::files::{
    MAX_VIEWABLE_FILE_BYTES, ensure_plain_relative, is_probably_binary, to_slash_path,
};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum ChangeStatus {
    /// New file (including files git does not track yet).
    Added,
    Modified,
    Deleted,
    Renamed,
}

/// One changed file (`FileChange` in src/shared/types/changes.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileChange {
    /// Path now (for a deleted file: where it was), relative to the project root.
    pub path: String,
    /// Path in `HEAD` when the file was renamed.
    pub old_path: Option<String>,
    pub status: ChangeStatus,
    pub additions: usize,
    pub deletions: usize,
    /// Binary files have no line counts.
    pub is_binary: bool,
}

/// The changed files of a project (`ProjectChanges` in src/shared/types/changes.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ProjectChanges {
    /// `false` for a folder that is not a git repository: there is nothing to compare against.
    pub is_git_repo: bool,
    pub files: Vec<FileChange>,
}

/// A file's content in `HEAD`, the "before" side of its diff (`BaseFile` in src/shared/types/changes.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(tag = "kind", rename_all = "camelCase")]
pub enum BaseFile {
    /// Not a git repository: there is no "before".
    None,
    /// Not in `HEAD` (a new file) is the empty text: every line is an addition.
    Text {
        text: String,
    },
    Binary,
    TooLarge,
}

fn open_repository(root: &Path) -> AppResult<Option<Repository>> {
    match Repository::open(root) {
        Ok(repository) => Ok(Some(repository)),
        Err(error) if error.code() == ErrorCode::NotFound => Ok(None),
        Err(error) => Err(error.into()),
    }
}

/// `HEAD`'s tree, or `None` in a repository without commits yet.
fn head_tree(repository: &Repository) -> AppResult<Option<Tree<'_>>> {
    match repository.head() {
        Ok(head) => Ok(Some(head.peel_to_tree()?)),
        Err(error) if matches!(error.code(), ErrorCode::UnbornBranch | ErrorCode::NotFound) => {
            Ok(None)
        }
        Err(error) => Err(error.into()),
    }
}

/// Every file that differs between `HEAD` and the working tree (staged or not, and untracked files
/// that are not ignored), with line counts. Renames are detected. Sorted by path.
pub fn changed_files(root: &Path) -> AppResult<ProjectChanges> {
    let Some(repository) = open_repository(root)? else {
        return Ok(ProjectChanges {
            is_git_repo: false,
            files: Vec::new(),
        });
    };
    let tree = head_tree(&repository)?;
    let mut options = DiffOptions::new();
    options
        .include_untracked(true)
        .recurse_untracked_dirs(true)
        .show_untracked_content(true);
    let mut diff = repository.diff_tree_to_workdir_with_index(tree.as_ref(), Some(&mut options))?;
    diff.find_similar(Some(
        DiffFindOptions::new().renames(true).for_untracked(true),
    ))?;

    let mut files = Vec::new();
    for (index, delta) in diff.deltas().enumerate() {
        let status = match delta.status() {
            Delta::Added | Delta::Untracked | Delta::Copied => ChangeStatus::Added,
            Delta::Modified | Delta::Typechange => ChangeStatus::Modified,
            Delta::Deleted => ChangeStatus::Deleted,
            Delta::Renamed => ChangeStatus::Renamed,
            _ => continue,
        };
        let new_path = delta.new_file().path();
        let old_path = delta.old_file().path();
        let Some(path) = new_path.or(old_path) else {
            continue;
        };
        let patch = Patch::from_diff(&diff, index)?;
        let is_binary = delta.flags().is_binary() || patch.is_none();
        let (additions, deletions) = match &patch {
            Some(patch) if !is_binary => {
                let (_, additions, deletions) = patch.line_stats()?;
                (additions, deletions)
            }
            _ => (0, 0),
        };
        files.push(FileChange {
            path: to_slash_path(path),
            old_path: (status == ChangeStatus::Renamed)
                .then(|| old_path.map(to_slash_path))
                .flatten(),
            status,
            additions,
            deletions,
            is_binary,
        });
    }
    files.sort_by(|a, b| a.path.cmp(&b.path));
    Ok(ProjectChanges {
        is_git_repo: true,
        files,
    })
}

/// The `HEAD` version of `relative_path` (pass a renamed file's old path), for the diff view.
pub fn base_file(root: &Path, relative_path: &str) -> AppResult<BaseFile> {
    ensure_plain_relative(relative_path)?;
    let Some(repository) = open_repository(root)? else {
        return Ok(BaseFile::None);
    };
    let Some(tree) = head_tree(&repository)? else {
        return Ok(BaseFile::Text {
            text: String::new(),
        });
    };
    let entry = match tree.get_path(Path::new(relative_path)) {
        Ok(entry) => entry,
        Err(error) if error.code() == ErrorCode::NotFound => {
            return Ok(BaseFile::Text {
                text: String::new(),
            });
        }
        Err(error) => return Err(error.into()),
    };
    let object = entry.to_object(&repository)?;
    let Some(blob) = object.as_blob() else {
        return Err(AppError::InvalidPath(relative_path.to_owned()));
    };
    if blob.size() as u64 > MAX_VIEWABLE_FILE_BYTES {
        return Ok(BaseFile::TooLarge);
    }
    let bytes = blob.content();
    if is_probably_binary(bytes) {
        return Ok(BaseFile::Binary);
    }
    match std::str::from_utf8(bytes) {
        Ok(text) => Ok(BaseFile::Text {
            text: text.strip_prefix('\u{feff}').unwrap_or(text).to_owned(),
        }),
        Err(_) => Ok(BaseFile::Binary),
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::fs;
    use std::path::PathBuf;
    use std::process::Command;

    fn git(dir: &Path, args: &[&str]) {
        let status = Command::new("git")
            .arg("-C")
            .arg(dir)
            .args(["-c", "user.name=Test", "-c", "user.email=test@example.com"])
            .args(args)
            .status()
            .unwrap();
        assert!(status.success(), "git {args:?}");
    }

    /// A repository with one commit: `keep.txt`, `edit.txt`, `remove.txt`, `move-me.txt`.
    fn repository() -> (tempfile::TempDir, PathBuf) {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().canonicalize().unwrap();
        git(&root, &["init", "-q"]);
        fs::write(root.join("keep.txt"), "same\n").unwrap();
        fs::write(root.join("edit.txt"), "one\ntwo\nthree\n").unwrap();
        fs::write(root.join("remove.txt"), "bye\n").unwrap();
        fs::write(
            root.join("move-me.txt"),
            "a long enough text\nso rename detection\nhas something to match\n",
        )
        .unwrap();
        fs::write(root.join(".gitignore"), "ignored.log\n").unwrap();
        git(&root, &["add", "."]);
        git(&root, &["commit", "-q", "-m", "init"]);
        (dir, root)
    }

    fn change<'a>(changes: &'a ProjectChanges, path: &str) -> &'a FileChange {
        changes
            .files
            .iter()
            .find(|file| file.path == path)
            .unwrap_or_else(|| panic!("{path} not in {:?}", changes.files))
    }

    #[test]
    fn lists_added_modified_deleted_and_renamed_files_with_counts() {
        let (_dir, root) = repository();
        fs::write(root.join("edit.txt"), "one\n2\nthree\nfour\n").unwrap();
        fs::remove_file(root.join("remove.txt")).unwrap();
        fs::create_dir(root.join("src")).unwrap();
        fs::write(root.join("src/new.ts"), "export {};\n").unwrap();
        fs::write(root.join("ignored.log"), "noise\n").unwrap();
        fs::rename(root.join("move-me.txt"), root.join("moved.txt")).unwrap();

        let changes = changed_files(&root).unwrap();
        assert!(changes.is_git_repo);
        let paths: Vec<_> = changes
            .files
            .iter()
            .map(|file| file.path.as_str())
            .collect();
        assert_eq!(paths, ["edit.txt", "moved.txt", "remove.txt", "src/new.ts"]);

        let edited = change(&changes, "edit.txt");
        assert_eq!(
            (edited.status, edited.additions, edited.deletions),
            (ChangeStatus::Modified, 2, 1)
        );
        assert_eq!(change(&changes, "remove.txt").status, ChangeStatus::Deleted);
        let added = change(&changes, "src/new.ts");
        assert_eq!((added.status, added.additions), (ChangeStatus::Added, 1));
        let moved = change(&changes, "moved.txt");
        assert_eq!(moved.status, ChangeStatus::Renamed);
        assert_eq!(moved.old_path.as_deref(), Some("move-me.txt"));
    }

    #[test]
    fn reports_an_unchanged_repository_and_a_plain_folder() {
        let (_dir, root) = repository();
        assert_eq!(changed_files(&root).unwrap().files, []);

        let plain = tempfile::tempdir().unwrap();
        let changes = changed_files(&plain.path().canonicalize().unwrap()).unwrap();
        assert!(!changes.is_git_repo);
    }

    #[test]
    fn treats_every_file_as_added_before_the_first_commit() {
        let dir = tempfile::tempdir().unwrap();
        let root = dir.path().canonicalize().unwrap();
        git(&root, &["init", "-q"]);
        fs::write(root.join("a.txt"), "x\n").unwrap();
        let changes = changed_files(&root).unwrap();
        assert_eq!(change(&changes, "a.txt").status, ChangeStatus::Added);
        assert_eq!(
            base_file(&root, "a.txt").unwrap(),
            BaseFile::Text {
                text: String::new()
            }
        );
    }

    #[test]
    fn reads_the_head_version_of_a_file() {
        let (_dir, root) = repository();
        fs::write(root.join("edit.txt"), "changed\n").unwrap();
        assert_eq!(
            base_file(&root, "edit.txt").unwrap(),
            BaseFile::Text {
                text: "one\ntwo\nthree\n".into()
            }
        );
        assert_eq!(
            base_file(&root, "brand-new.txt").unwrap(),
            BaseFile::Text {
                text: String::new()
            }
        );
        assert_eq!(
            base_file(&root, "../outside").unwrap_err().kind(),
            "outsideWorkspace"
        );

        let plain = tempfile::tempdir().unwrap();
        assert_eq!(
            base_file(&plain.path().canonicalize().unwrap(), "a.txt").unwrap(),
            BaseFile::None
        );
    }
}
