//! Cloning a repository into a new folder the user chose (explicit action only). Runs the user's own `git`,
//! so their credentials helpers, SSH keys and config apply as in a terminal; it never prompts (there is no
//! terminal), so a repository that needs a login fails with git's own message.

use std::path::{Path, PathBuf};

use crate::error::{AppError, AppResult};
use crate::worktrees::run_git;

/// Only network addresses: `https://`, `http://`, `ssh://`, `git://` and `user@host:path`. Local paths and git's
/// helper transports (`ext::`, `file:`) are refused, and so is anything git could read as an option.
pub fn validate_url(url: &str) -> AppResult<&str> {
    let url = url.trim();
    let bad = |reason: &str| {
        Err(AppError::InvalidInput(format!(
            "repository address: {reason}"
        )))
    };
    if url.is_empty() {
        return bad("enter the address of the repository");
    }
    if url.starts_with('-') || url.chars().any(|c| c.is_whitespace() || c.is_control()) {
        return bad("it must not contain spaces or start with a dash");
    }
    let schemes = ["https://", "http://", "ssh://", "git://"];
    let has_scheme = schemes.iter().any(|scheme| url.starts_with(scheme));
    let scp_like = url
        .split_once(':')
        .is_some_and(|(host, path)| host.contains('@') && !host.contains('/') && !path.is_empty());
    if has_scheme || scp_like {
        Ok(url)
    } else {
        bad("use an https://, ssh:// or git@host:path address")
    }
}

/// The folder name a clone gets: the last part of the address without `.git`, with only safe characters.
pub fn folder_name_for(url: &str) -> Option<String> {
    let trimmed = url.trim().trim_end_matches('/');
    let last = trimmed.rsplit(['/', ':']).next()?;
    let name = last.strip_suffix(".git").unwrap_or(last);
    let safe: String = name
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || matches!(c, '-' | '_' | '.') {
                c
            } else {
                '-'
            }
        })
        .collect();
    let safe = safe.trim_matches(['.', '-']).to_owned();
    (!safe.is_empty()).then_some(safe)
}

/// Clones `url` into `<parent>/<name from the address>` and returns that folder. Refuses a folder that
/// already exists, so nothing on disk is ever overwritten.
pub fn clone_repository(url: &str, parent: &Path) -> AppResult<PathBuf> {
    let url = validate_url(url)?;
    let name = folder_name_for(url).ok_or_else(|| {
        AppError::InvalidInput("repository address: could not tell the repository's name".into())
    })?;
    let parent = parent.canonicalize()?;
    if !parent.is_dir() {
        return Err(AppError::InvalidPath(parent.display().to_string()));
    }
    let target = parent.join(&name);
    if target.exists() {
        return Err(AppError::Conflict(format!(
            "{} already exists in that folder",
            target.display()
        )));
    }
    run_git(
        &parent,
        &[
            "-c",
            "protocol.ext.allow=never",
            "clone",
            "--no-recurse-submodules",
            "--",
            url,
            &name,
        ],
    )?;
    Ok(target)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_network_addresses() {
        for url in [
            "https://github.com/a/b.git",
            "ssh://git@host/a/b",
            "git://host/a/b",
            "git@github.com:a/b.git",
        ] {
            assert!(validate_url(url).is_ok(), "{url}");
        }
    }

    #[test]
    fn refuses_options_local_paths_and_helper_transports() {
        for url in [
            "",
            "  ",
            "--upload-pack=evil",
            "/tmp/repo",
            "file:///tmp/repo",
            "ext::sh -c evil",
            "https://host/a b",
            "../repo",
        ] {
            assert!(validate_url(url).is_err(), "{url}");
        }
    }

    #[test]
    fn names_the_folder_after_the_repository() {
        assert_eq!(
            folder_name_for("https://github.com/a/baddy.git").as_deref(),
            Some("baddy")
        );
        assert_eq!(
            folder_name_for("git@github.com:a/my_app/").as_deref(),
            Some("my_app")
        );
        assert_eq!(
            folder_name_for("https://host/a/we ird$").as_deref(),
            Some("we-ird")
        );
        assert_eq!(folder_name_for("https://host/..").as_deref(), None);
    }

    #[test]
    fn refuses_to_clone_into_an_existing_folder() {
        let parent = tempfile::tempdir().expect("temp dir");
        std::fs::create_dir(parent.path().join("repo")).expect("create");
        let error = clone_repository("https://example.invalid/a/repo.git", parent.path())
            .expect_err("exists");
        assert!(matches!(error, AppError::Conflict(_)));
    }
}
