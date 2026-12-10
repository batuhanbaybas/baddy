//! Duplicating a file or folder next to the original, from an explicit action of the user.

use std::fs;
use std::path::Path;

use super::paths::to_slash_path;
use super::relocate::resolve_entry;
use crate::error::{AppError, AppResult};

/// `main.tsx` → `main copy.tsx`, then `main copy 2.tsx`; `Makefile` → `Makefile copy`; `.env` → `.env copy`.
/// A folder keeps its whole name (`assets` → `assets copy`).
pub(super) fn copy_name(name: &str, is_dir: bool, number: u32) -> String {
    let suffix = if number <= 1 {
        " copy".to_owned()
    } else {
        format!(" copy {number}")
    };
    match name.rfind('.') {
        Some(dot) if !is_dir && dot > 0 && dot + 1 < name.len() => {
            format!("{}{suffix}{}", &name[..dot], &name[dot..])
        }
        _ => format!("{name}{suffix}"),
    }
}

/// Copies the file or folder `relative_path` into the same folder under a free "copy" name and returns the
/// copy's project-relative path. Never replaces anything. Symbolic links are not followed or copied, and the
/// git folder is never duplicated.
pub fn duplicate_entry(root: &Path, relative_path: &str) -> AppResult<String> {
    let source = resolve_entry(root, relative_path)?;
    let metadata = source.symlink_metadata()?;
    let name = source
        .file_name()
        .and_then(|name| name.to_str())
        .ok_or_else(|| AppError::InvalidPath(relative_path.to_owned()))?;
    if metadata.file_type().is_symlink() {
        return Err(AppError::InvalidInput(
            "a symbolic link cannot be duplicated".into(),
        ));
    }
    if name == ".git" {
        return Err(AppError::InvalidInput(
            "the git folder cannot be duplicated".into(),
        ));
    }
    let parent = source
        .parent()
        .ok_or_else(|| AppError::InvalidPath(relative_path.to_owned()))?;
    let is_dir = metadata.is_dir();
    let target = (1..)
        .map(|number| parent.join(copy_name(name, is_dir, number)))
        .find(|candidate| candidate.symlink_metadata().is_err())
        .ok_or_else(|| AppError::Internal("no free name for the copy".into()))?;
    if is_dir {
        copy_folder(&source, &target)?;
    } else {
        fs::copy(&source, &target)?;
    }
    Ok(to_slash_path(target.strip_prefix(root).unwrap_or(&target)))
}

fn copy_folder(from: &Path, to: &Path) -> AppResult<()> {
    fs::create_dir(to)?;
    for entry in fs::read_dir(from)? {
        let entry = entry?;
        let file_type = entry.file_type()?;
        let target = to.join(entry.file_name());
        if file_type.is_dir() {
            copy_folder(&entry.path(), &target)?;
        } else if file_type.is_file() {
            fs::copy(entry.path(), &target)?;
        }
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::super::test_support::project;
    use super::*;

    #[test]
    fn names_copies_before_the_extension() {
        assert_eq!(copy_name("main.tsx", false, 1), "main copy.tsx");
        assert_eq!(copy_name("main.tsx", false, 3), "main copy 3.tsx");
        assert_eq!(copy_name("a.test.ts", false, 1), "a.test copy.ts");
        assert_eq!(copy_name("Makefile", false, 1), "Makefile copy");
        assert_eq!(copy_name(".env", false, 1), ".env copy");
        assert_eq!(copy_name("v1.2", true, 1), "v1.2 copy");
    }

    #[test]
    fn duplicates_a_file_and_picks_the_next_free_name() {
        let (_dir, root) = project();
        fs::write(root.join("b.txt"), "content").unwrap();
        assert_eq!(duplicate_entry(&root, "b.txt").unwrap(), "b copy.txt");
        assert_eq!(duplicate_entry(&root, "b.txt").unwrap(), "b copy 2.txt");
        assert_eq!(
            fs::read_to_string(root.join("b copy 2.txt")).unwrap(),
            "content"
        );
        assert_eq!(fs::read_to_string(root.join("b.txt")).unwrap(), "content");
    }

    #[test]
    fn duplicates_a_folder_with_everything_inside() {
        let (_dir, root) = project();
        fs::write(root.join("src/app/extra.txt"), "x").unwrap();
        assert_eq!(duplicate_entry(&root, "src/app").unwrap(), "src/app copy");
        assert!(root.join("src/app copy/main.tsx").is_file());
        assert_eq!(
            fs::read_to_string(root.join("src/app copy/extra.txt")).unwrap(),
            "x"
        );
        assert!(root.join("src/app/extra.txt").is_file());
    }

    #[test]
    fn refuses_the_git_folder_and_missing_or_outside_paths() {
        let (_dir, root) = project();
        assert_eq!(
            duplicate_entry(&root, ".git").unwrap_err().kind(),
            "invalidInput"
        );
        assert_eq!(
            duplicate_entry(&root, "nope.txt").unwrap_err().kind(),
            "notFound"
        );
        assert!(duplicate_entry(&root, "../outside").is_err());
    }
}
