//! A file's content in `HEAD`: the "before" side of its diff.

use std::path::Path;

use git2::ErrorCode;

use super::repository::{head_tree, open_repository};
use super::types::BaseFile;
use crate::error::{AppError, AppResult};
use crate::files::{GitIgnore, MAX_VIEWABLE_FILE_BYTES, ensure_plain_relative, is_probably_binary};

/// The `HEAD` version of `relative_path` (pass a renamed file's old path), for the diff view.
pub fn base_file(root: &Path, relative_path: &str) -> AppResult<BaseFile> {
    ensure_plain_relative(relative_path)?;
    let Some(repository) = open_repository(root)? else {
        return Ok(BaseFile::None);
    };
    // A file with no committed version: new, unless git will never take it.
    let uncommitted = || {
        if GitIgnore::open(root).is_ignored(relative_path, false) {
            BaseFile::Ignored
        } else {
            BaseFile::Text {
                text: String::new(),
            }
        }
    };
    let Some(tree) = head_tree(&repository)? else {
        return Ok(uncommitted());
    };
    let entry = match tree.get_path(Path::new(relative_path)) {
        Ok(entry) => entry,
        Err(error) if error.code() == ErrorCode::NotFound => {
            return Ok(uncommitted());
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
    use std::fs;

    use super::super::test_support::repository;
    use super::*;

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
        fs::write(root.join("ignored.log"), "noise\n").unwrap();
        assert_eq!(base_file(&root, "ignored.log").unwrap(), BaseFile::Ignored);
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
