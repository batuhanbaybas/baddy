//! Which entries of a project will not go to git, so the file tree and the diff view can mark them.

use std::fs;
use std::path::Path;

use git2::{Index, Repository};

/// The project's ignore rules and index (read-only). Outside a git repository nothing is marked.
pub struct GitIgnore {
    repository: Option<(Repository, Index)>,
}

impl GitIgnore {
    pub fn open(root: &Path) -> Self {
        // A repository that cannot be read only costs the marks, never the listing.
        let repository = Repository::open(root).ok().and_then(|repository| {
            let index = repository.index().ok()?;
            Some((repository, index))
        });
        Self { repository }
    }

    /// Whether git leaves out `path` (project-relative, `/`-separated): `.git` itself, or an entry matched by
    /// the ignore rules that holds nothing tracked.
    pub fn is_ignored(&self, path: &str, is_directory: bool) -> bool {
        let Some((repository, index)) = &self.repository else {
            return false;
        };
        if path.split('/').any(|name| name == ".git") {
            return true;
        }
        // A tracked file goes to git even when an ignore rule matches it.
        let tracked = if is_directory {
            index.find_prefix(format!("{path}/")).is_ok()
        } else {
            index.get_path(Path::new(path), 0).is_some()
        };
        if tracked {
            return false;
        }
        repository.is_path_ignored(path).unwrap_or(false)
            || (is_directory && ignores_itself(repository, path))
    }
}

/// A folder whose own `.gitignore` is `*` (`.baddy/`, many caches): no rule names the folder, yet nothing in
/// it goes to git.
fn ignores_itself(repository: &Repository, path: &str) -> bool {
    let Some(workdir) = repository.workdir() else {
        return false;
    };
    let Ok(rules) = fs::read_to_string(workdir.join(path).join(".gitignore")) else {
        return false;
    };
    rules.lines().any(|line| line.trim() == "*") && !rules.lines().any(|line| line.starts_with('!'))
}

#[cfg(test)]
mod tests {
    use super::super::test_support::project;
    use super::*;

    #[test]
    fn marks_what_git_leaves_out() {
        let (_dir, root) = project();
        fs::remove_dir(root.join(".git")).unwrap();
        let repository = Repository::init(&root).unwrap();
        fs::create_dir_all(root.join(".baddy")).unwrap();
        fs::write(root.join(".baddy/.gitignore"), "*\n").unwrap();
        let ignore = GitIgnore::open(&root);
        for (path, is_directory) in [
            (".git", true),
            (".baddy", true),
            ("node_modules", true),
            ("node_modules/pkg", true),
        ] {
            assert!(ignore.is_ignored(path, is_directory), "{path}");
        }
        for (path, is_directory) in [("src", true), ("README.md", false), (".gitignore", false)] {
            assert!(!ignore.is_ignored(path, is_directory), "{path}");
        }

        fs::write(root.join("node_modules/pkg/kept.js"), "").unwrap();
        let mut forced = repository.index().unwrap();
        forced
            .add_all(
                ["node_modules/pkg/kept.js"],
                git2::IndexAddOption::FORCE,
                None,
            )
            .unwrap();
        forced.write().unwrap();
        let ignore = GitIgnore::open(&root);
        assert!(!ignore.is_ignored("node_modules", true));
        assert!(!ignore.is_ignored("node_modules/pkg/kept.js", false));
    }

    #[test]
    fn marks_nothing_outside_a_repository() {
        let (_dir, root) = project();
        assert!(!GitIgnore::open(&root).is_ignored("node_modules", true));
    }
}
