//! The two safe ways to touch a JSON file: read it with a format-version check (a corrupt file is set aside, a
//! newer one refused) and write it atomically (temporary file + rename).

use std::path::Path;
use std::sync::atomic::{AtomicU64, Ordering};

use serde::Deserialize;

use crate::error::{AppError, AppResult};

/// Current format of both files. Bump it with a migration when a shape changes.
pub const FORMAT_VERSION: u32 = 1;

/// Reads `path`; `None` when it does not exist. A file written by a newer version is refused
/// (`unsupported`) instead of being overwritten later; an unreadable one is set aside as `*.corrupt`.
pub(super) fn read_versioned<T: for<'de> Deserialize<'de>>(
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

/// Gives `<project>/.baddy/` its own `.gitignore` (`*`) the first time, so it never shows up as an agent change or
/// pollutes the user's `git status`; the user's own `.gitignore` is not touched.
pub(super) fn ensure_baddy_ignore(root: &Path) -> AppResult<()> {
    let ignore = root.join(".baddy").join(".gitignore");
    if !ignore.exists() {
        write_atomic(&ignore, b"*\n")?;
    }
    Ok(())
}

/// Writes `bytes` to `path` through a temporary file in the same folder, creating the folder if needed.
pub(super) fn write_atomic(path: &Path, bytes: &[u8]) -> AppResult<()> {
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
