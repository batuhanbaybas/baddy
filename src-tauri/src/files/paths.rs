//! Keeping every path the frontend sends inside the project: resolve it against the root and refuse anything that
//! escapes (`..`, absolute paths, symlinks that lead out).

use std::path::{Component, Path, PathBuf};

use crate::error::{AppError, AppResult};

/// Resolves `relative` (empty for the root) against `root` and checks the result stays inside it,
/// symlinks included. `root` must already be canonical.
pub fn resolve_inside(root: &Path, relative: &str) -> AppResult<PathBuf> {
    ensure_plain_relative(relative)?;
    let resolved = root.join(relative).canonicalize().map_err(|error| {
        if error.kind() == std::io::ErrorKind::NotFound {
            AppError::NotFound(relative.to_owned())
        } else {
            error.into()
        }
    })?;
    if !resolved.starts_with(root) {
        return Err(AppError::OutsideWorkspace(relative.to_owned()));
    }
    Ok(resolved)
}

/// Accepts only a relative path made of plain names (`.` allowed): no `..`, no root, no drive prefix.
pub fn ensure_plain_relative(relative: &str) -> AppResult<()> {
    let is_plain = Path::new(relative)
        .components()
        .all(|component| matches!(component, Component::Normal(_) | Component::CurDir));
    if is_plain {
        Ok(())
    } else {
        Err(AppError::OutsideWorkspace(relative.to_owned()))
    }
}

/// A path as `/`-separated text, the form the frontend uses for project-relative paths.
pub fn to_slash_path(path: &Path) -> String {
    path.components()
        .map(|component| component.as_os_str().to_string_lossy())
        .collect::<Vec<_>>()
        .join("/")
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plain_relative_paths_are_accepted_and_the_rest_refused() {
        assert!(ensure_plain_relative("").is_ok());
        assert!(ensure_plain_relative("src/./app").is_ok());
        for path in ["..", "src/../..", "/etc"] {
            assert_eq!(
                ensure_plain_relative(path).unwrap_err().kind(),
                "outsideWorkspace",
                "{path}"
            );
        }
    }

    #[test]
    fn paths_are_written_with_slashes() {
        assert_eq!(
            to_slash_path(Path::new("src/app/main.tsx")),
            "src/app/main.tsx"
        );
    }
}
