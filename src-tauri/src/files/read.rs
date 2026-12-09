//! Reading one file for the viewer: text, binary or too large. Never writes.

use std::path::Path;

use serde::Serialize;

use super::paths::{resolve_inside, to_slash_path};
use super::version::content_version;
use crate::error::{AppError, AppResult};

/// Files larger than this are not sent to the viewer (the editor would struggle and they are rarely source).
pub const MAX_VIEWABLE_FILE_BYTES: u64 = 2 * 1024 * 1024;

/// Bytes checked for a NUL byte, like git's own binary detection.
const BINARY_SNIFF_BYTES: usize = 8000;

/// A file's contents for the viewer (`FileContent` in src/shared/types/files.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(
    tag = "kind",
    rename_all = "camelCase",
    rename_all_fields = "camelCase"
)]
pub enum FileContent {
    Text {
        path: String,
        text: String,
        /// Fingerprint of the bytes on disk; send it back when saving to detect changes made meanwhile.
        version: String,
    },
    /// Not UTF-8 text (an image, an archive, ...): shown as a notice, never decoded.
    Binary {
        path: String,
        size: u64,
    },
    TooLarge {
        path: String,
        size: u64,
        limit: u64,
    },
}

/// Reads a file inside the project at `root` (canonical) for display. Never writes.
pub fn read_file(root: &Path, relative_path: &str) -> AppResult<FileContent> {
    let file = resolve_inside(root, relative_path)?;
    let metadata = file.metadata()?;
    if !metadata.is_file() {
        return Err(AppError::InvalidPath(relative_path.to_owned()));
    }
    let path = to_slash_path(
        file.strip_prefix(root)
            .map_err(|error| AppError::Internal(error.to_string()))?,
    );
    let size = metadata.len();
    if size > MAX_VIEWABLE_FILE_BYTES {
        return Ok(FileContent::TooLarge {
            path,
            size,
            limit: MAX_VIEWABLE_FILE_BYTES,
        });
    }
    Ok(classify_bytes(path, std::fs::read(&file)?))
}

/// A NUL byte near the start means binary, like git's own check.
pub fn is_probably_binary(bytes: &[u8]) -> bool {
    bytes[..bytes.len().min(BINARY_SNIFF_BYTES)].contains(&0)
}

/// Text when the bytes are UTF-8 without NUL bytes near the start, otherwise binary.
fn classify_bytes(path: String, bytes: Vec<u8>) -> FileContent {
    let size = bytes.len() as u64;
    if is_probably_binary(&bytes) {
        return FileContent::Binary { path, size };
    }
    let version = content_version(&bytes);
    match String::from_utf8(bytes) {
        Ok(text) => FileContent::Text {
            path,
            version,
            // A leading BOM is not part of the text the user reads or comments on.
            text: text
                .strip_prefix('\u{feff}')
                .map(str::to_owned)
                .unwrap_or(text),
        },
        Err(_) => FileContent::Binary { path, size },
    }
}

#[cfg(test)]
mod tests {
    use std::fs;

    use super::super::test_support::project;
    use super::*;

    #[test]
    fn reads_text_files_with_root_relative_paths() {
        let (_dir, root) = project();
        fs::write(root.join("src/app/main.tsx"), "\u{feff}export {};\n").unwrap();
        assert_eq!(
            read_file(&root, "src/./app/main.tsx").unwrap(),
            FileContent::Text {
                path: "src/app/main.tsx".into(),
                text: "export {};\n".into(),
                version: content_version("\u{feff}export {};\n".as_bytes()),
            }
        );
    }

    #[test]
    fn reports_binary_and_too_large_files_without_their_bytes() {
        let (_dir, root) = project();
        fs::write(root.join("logo.png"), [0x89, b'P', b'N', b'G', 0, 1]).unwrap();
        fs::write(root.join("latin1.txt"), [b'c', b'a', 0xe9]).unwrap();
        let large = fs::File::create(root.join("big.log")).unwrap();
        large.set_len(MAX_VIEWABLE_FILE_BYTES + 1).unwrap();

        assert_eq!(
            read_file(&root, "logo.png").unwrap(),
            FileContent::Binary {
                path: "logo.png".into(),
                size: 6
            }
        );
        assert!(matches!(
            read_file(&root, "latin1.txt").unwrap(),
            FileContent::Binary { .. }
        ));
        assert_eq!(
            read_file(&root, "big.log").unwrap(),
            FileContent::TooLarge {
                path: "big.log".into(),
                size: MAX_VIEWABLE_FILE_BYTES + 1,
                limit: MAX_VIEWABLE_FILE_BYTES,
            }
        );
    }

    #[test]
    fn refuses_to_read_outside_the_project_or_a_folder() {
        let (_dir, root) = project();
        assert_eq!(
            read_file(&root, "../x").unwrap_err().kind(),
            "outsideWorkspace"
        );
        assert_eq!(read_file(&root, "src").unwrap_err().kind(), "invalidPath");
        assert_eq!(
            read_file(&root, "missing.txt").unwrap_err().kind(),
            "notFound"
        );
    }

    #[test]
    fn serializes_file_content_with_a_kind_tag() {
        let json = serde_json::to_value(FileContent::TooLarge {
            path: "a".into(),
            size: 2,
            limit: 1,
        })
        .unwrap();
        assert_eq!(
            json,
            serde_json::json!({ "kind": "tooLarge", "path": "a", "size": 2, "limit": 1 })
        );
    }
}
