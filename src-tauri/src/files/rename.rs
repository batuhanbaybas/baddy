//! Renaming a file or folder inside its own folder, from an explicit action of the user.

use std::fs;
use std::path::Path;

use super::create::ensure_entry_name;
use super::paths::to_slash_path;
use super::relocate::resolve_entry;
use crate::error::{AppError, AppResult};

/// Gives the file or folder `relative_path` the name `new_name` (same folder) and returns its new
/// project-relative path. Never replaces anything (`conflict` when another entry has that name); a change
/// of letter case only (`readme.md` → `README.md`) is allowed even where the file system ignores case.
pub fn rename_entry(root: &Path, relative_path: &str, new_name: &str) -> AppResult<String> {
    let new_name = new_name.trim();
    ensure_entry_name(new_name)?;
    let source = resolve_entry(root, relative_path)?;
    let parent = source
        .parent()
        .ok_or_else(|| AppError::InvalidPath(relative_path.to_owned()))?;
    let target = parent.join(new_name);
    if target == source {
        return Ok(relative_path.to_owned());
    }
    if target.symlink_metadata().is_ok() && !is_same_entry(&source, &target) {
        return Err(AppError::Conflict(new_name.to_owned()));
    }
    fs::rename(&source, &target)?;
    Ok(to_slash_path(target.strip_prefix(root).unwrap_or(&target)))
}

/// Whether both names reach the same file (the case of a case-insensitive file system).
fn is_same_entry(source: &Path, target: &Path) -> bool {
    matches!(
        (source.canonicalize(), target.canonicalize()),
        (Ok(a), Ok(b)) if a == b
    )
}

#[cfg(test)]
mod tests {
    use super::super::test_support::project;
    use super::*;

    #[test]
    fn renames_a_file_and_a_folder_in_place() {
        let (_dir, root) = project();
        fs::create_dir_all(root.join("a/inner")).unwrap();
        fs::write(root.join("a/file.txt"), "x").unwrap();

        assert_eq!(
            rename_entry(&root, "a/file.txt", " renamed.txt ").unwrap(),
            "a/renamed.txt"
        );
        assert!(root.join("a/renamed.txt").is_file() && !root.join("a/file.txt").exists());
        assert_eq!(rename_entry(&root, "a", "b").unwrap(), "b");
        assert!(root.join("b/inner").is_dir() && !root.join("a").exists());
    }

    #[test]
    fn never_replaces_an_existing_entry() {
        let (_dir, root) = project();
        fs::write(root.join("one.txt"), "1").unwrap();
        fs::write(root.join("two.txt"), "2").unwrap();
        assert_eq!(
            rename_entry(&root, "one.txt", "two.txt")
                .unwrap_err()
                .kind(),
            "conflict"
        );
        assert_eq!(fs::read_to_string(root.join("two.txt")).unwrap(), "2");
        assert_eq!(
            rename_entry(&root, "one.txt", "one.txt").unwrap(),
            "one.txt"
        );
    }

    #[test]
    fn allows_changing_only_the_letter_case() {
        let (_dir, root) = project();
        fs::write(root.join("readme.md"), "x").unwrap();
        assert_eq!(
            rename_entry(&root, "readme.md", "README.md").unwrap(),
            "README.md"
        );
        let names: Vec<_> = fs::read_dir(&root)
            .unwrap()
            .map(|entry| entry.unwrap().file_name().to_string_lossy().into_owned())
            .collect();
        assert!(names.contains(&"README.md".to_owned()), "{names:?}");
    }

    #[test]
    fn refuses_bad_names_outside_paths_and_the_root() {
        let (_dir, root) = project();
        fs::write(root.join("a.txt"), "x").unwrap();
        for bad in ["", "  ", ".", "..", "x/y", "x\\y"] {
            assert_eq!(
                rename_entry(&root, "a.txt", bad).unwrap_err().kind(),
                "invalidInput",
                "{bad:?}"
            );
        }
        assert_eq!(
            rename_entry(&root, "../a.txt", "b").unwrap_err().kind(),
            "outsideWorkspace"
        );
        assert_eq!(
            rename_entry(&root, "", "b").unwrap_err().kind(),
            "invalidPath"
        );
        assert_eq!(
            rename_entry(&root, "nope.txt", "b").unwrap_err().kind(),
            "notFound"
        );
        assert!(root.join("a.txt").exists());
    }
}
