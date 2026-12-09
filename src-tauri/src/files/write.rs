//! Saving a file the user edited: only from an explicit save, atomically, never over unseen changes.

use std::path::Path;

use super::paths::resolve_inside;
use super::version::content_version;
use crate::error::{AppError, AppResult};

const BOM: &str = "\u{feff}";

/// Saves `text` over an existing text file inside the project and returns the new version. Called only
/// from an explicit save. With `expected_version`, refuses (`conflict`) when the file changed on disk
/// since that version was read. The write is atomic (temporary file + rename), keeps the file's
/// permissions and its UTF-8 BOM, if it had one.
pub fn write_text_file(
    root: &Path,
    relative_path: &str,
    text: &str,
    expected_version: Option<&str>,
) -> AppResult<String> {
    let file = resolve_inside(root, relative_path)?;
    let metadata = file.metadata()?;
    if !metadata.is_file() {
        return Err(AppError::InvalidPath(relative_path.to_owned()));
    }
    let current = std::fs::read(&file)?;
    if expected_version.is_some_and(|expected| expected != content_version(&current)) {
        return Err(AppError::Conflict(relative_path.to_owned()));
    }

    let mut bytes = Vec::with_capacity(text.len() + BOM.len());
    if current.starts_with(BOM.as_bytes()) {
        bytes.extend_from_slice(BOM.as_bytes());
    }
    bytes.extend_from_slice(text.as_bytes());

    let file_name = file
        .file_name()
        .ok_or_else(|| AppError::InvalidPath(relative_path.to_owned()))?
        .to_string_lossy();
    let temp = file.with_file_name(format!(".{file_name}.baddy-{}.tmp", std::process::id()));
    let written = std::fs::write(&temp, &bytes)
        .and_then(|()| std::fs::set_permissions(&temp, metadata.permissions()))
        .and_then(|()| std::fs::rename(&temp, &file));
    if let Err(error) = written {
        // Best effort: never leave the temporary file behind in the user's project.
        let _ = std::fs::remove_file(&temp);
        return Err(error.into());
    }
    Ok(content_version(&bytes))
}

#[cfg(test)]
mod tests {
    use std::fs;

    use super::super::read::{FileContent, read_file};
    use super::super::test_support::project;
    use super::*;

    fn version_of(root: &Path, path: &str) -> String {
        match read_file(root, path).unwrap() {
            FileContent::Text { version, .. } => version,
            other => panic!("expected text, got {other:?}"),
        }
    }

    #[test]
    fn saves_a_file_and_returns_its_new_version() {
        let (_dir, root) = project();
        let version = version_of(&root, "README.md");
        let saved = write_text_file(&root, "README.md", "# Hi\n", Some(&version)).unwrap();
        assert_eq!(
            fs::read_to_string(root.join("README.md")).unwrap(),
            "# Hi\n"
        );
        assert_eq!(saved, version_of(&root, "README.md"));
        let leftovers = fs::read_dir(&root)
            .unwrap()
            .filter(|entry| {
                entry
                    .as_ref()
                    .unwrap()
                    .file_name()
                    .to_string_lossy()
                    .ends_with(".tmp")
            })
            .count();
        assert_eq!(leftovers, 0);
    }

    #[test]
    fn refuses_to_save_over_changes_made_on_disk() {
        let (_dir, root) = project();
        let version = version_of(&root, "b.txt");
        fs::write(root.join("b.txt"), "written by the agent").unwrap();
        let error = write_text_file(&root, "b.txt", "mine", Some(&version)).unwrap_err();
        assert_eq!(error.kind(), "conflict");
        assert_eq!(
            fs::read_to_string(root.join("b.txt")).unwrap(),
            "written by the agent"
        );
        // Without a version (the user chose to overwrite) the save goes through.
        write_text_file(&root, "b.txt", "mine", None).unwrap();
        assert_eq!(fs::read_to_string(root.join("b.txt")).unwrap(), "mine");
    }

    #[test]
    fn keeps_the_bom_and_permissions_when_saving() {
        let (_dir, root) = project();
        fs::write(root.join("bom.txt"), "\u{feff}old").unwrap();
        write_text_file(&root, "bom.txt", "new", None).unwrap();
        assert_eq!(
            fs::read(root.join("bom.txt")).unwrap(),
            "\u{feff}new".as_bytes()
        );

        #[cfg(unix)]
        {
            use std::os::unix::fs::PermissionsExt;
            fs::write(root.join("run.sh"), "echo").unwrap();
            fs::set_permissions(root.join("run.sh"), fs::Permissions::from_mode(0o755)).unwrap();
            write_text_file(&root, "run.sh", "echo hi", None).unwrap();
            let mode = fs::metadata(root.join("run.sh"))
                .unwrap()
                .permissions()
                .mode();
            assert_eq!(mode & 0o777, 0o755);
        }
    }

    #[test]
    fn refuses_to_save_outside_the_project_or_a_new_file() {
        let (_dir, root) = project();
        assert_eq!(
            write_text_file(&root, "../x", "", None).unwrap_err().kind(),
            "outsideWorkspace"
        );
        assert_eq!(
            write_text_file(&root, "new.txt", "", None)
                .unwrap_err()
                .kind(),
            "notFound"
        );
        assert!(!root.join("new.txt").exists());
    }
}
