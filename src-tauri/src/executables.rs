//! Finding programs the user installed (the `claude` CLI, `npx`...).
//!
//! A desktop app started from the Dock does not inherit the shell's `PATH`, and agent CLIs are usually
//! installed in one of a few well-known folders, so those are searched too.

use std::path::{Path, PathBuf};

/// Folders searched besides `PATH`.
pub fn extra_search_dirs(home: Option<&Path>) -> Vec<PathBuf> {
    let mut dirs: Vec<PathBuf> = ["/opt/homebrew/bin", "/usr/local/bin"]
        .iter()
        .map(PathBuf::from)
        .collect();
    if let Some(home) = home {
        for relative in [
            ".local/bin",
            ".claude/local",
            ".cargo/bin",
            ".npm-global/bin",
            ".bun/bin",
        ] {
            dirs.push(home.join(relative));
        }
    }
    dirs
}

/// The folders to search for programs: the process's `PATH` first, then the usual install folders.
pub fn search_dirs() -> Vec<PathBuf> {
    let mut dirs: Vec<PathBuf> = std::env::var_os("PATH")
        .map(|path| std::env::split_paths(&path).collect())
        .unwrap_or_default();
    dirs.extend(extra_search_dirs(std::env::home_dir().as_deref()));
    dirs
}

fn is_runnable(path: &Path) -> bool {
    if !path.is_file() {
        return false;
    }
    #[cfg(unix)]
    {
        use std::os::unix::fs::PermissionsExt;
        path.metadata()
            .is_ok_and(|meta| meta.permissions().mode() & 0o111 != 0)
    }
    #[cfg(not(unix))]
    {
        true
    }
}

/// Where `command` is: itself when it contains a path separator, else the first match in `dirs`.
pub fn find_executable(command: &str, dirs: &[PathBuf]) -> Option<PathBuf> {
    if command.contains('/') || command.contains(std::path::MAIN_SEPARATOR) {
        let path = PathBuf::from(command);
        return is_runnable(&path).then_some(path);
    }
    dirs.iter()
        .map(|dir| dir.join(command))
        .find(|candidate| is_runnable(candidate))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[cfg(unix)]
    #[test]
    fn finds_executables_by_name_and_by_path() {
        use std::os::unix::fs::PermissionsExt;
        let dir = tempfile::tempdir().unwrap();
        let program = dir.path().join("my-agent");
        std::fs::write(&program, "#!/bin/sh\n").unwrap();
        std::fs::set_permissions(&program, std::fs::Permissions::from_mode(0o755)).unwrap();
        let plain = dir.path().join("notes.txt");
        std::fs::write(&plain, "x").unwrap();
        let dirs = [dir.path().to_path_buf()];
        assert_eq!(find_executable("my-agent", &dirs), Some(program.clone()));
        assert_eq!(
            find_executable(program.to_str().unwrap(), &[]),
            Some(program)
        );
        assert_eq!(find_executable("notes.txt", &dirs), None);
        assert_eq!(find_executable("missing", &dirs), None);
    }

    #[test]
    fn the_extra_folders_include_the_usual_install_places() {
        let dirs = extra_search_dirs(Some(Path::new("/home/me")));
        assert!(dirs.contains(&PathBuf::from("/opt/homebrew/bin")));
        assert!(dirs.contains(&PathBuf::from("/home/me/.local/bin")));
    }
}
