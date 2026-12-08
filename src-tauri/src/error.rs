//! The app's single error type. Serialized to the frontend as `{ kind, message }`,
//! matching `AppError` in `src/shared/types/error.ts` exactly.

use serde::{Serialize, Serializer, ser::SerializeStruct};

#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("File system error: {0}")]
    Io(#[from] std::io::Error),

    #[error("Invalid path: {0}")]
    InvalidPath(String),

    #[error("Path is outside the workspace: {0}")]
    OutsideWorkspace(String),

    #[error("Not found: {0}")]
    NotFound(String),

    #[error("Invalid input: {0}")]
    InvalidInput(String),

    #[error("Git error: {0}")]
    Git(String),

    /// The file changed on disk since it was read (e.g. the agent wrote it); nothing was written.
    #[error("Changed on disk since it was opened: {0}")]
    Conflict(String),

    #[error("Not supported yet: {0}")]
    Unsupported(String),

    #[error("Internal error: {0}")]
    Internal(String),
}

impl AppError {
    /// Same values as the TS `AppErrorKind` union.
    pub fn kind(&self) -> &'static str {
        match self {
            Self::Io(_) => "io",
            Self::InvalidPath(_) => "invalidPath",
            Self::OutsideWorkspace(_) => "outsideWorkspace",
            Self::NotFound(_) => "notFound",
            Self::InvalidInput(_) => "invalidInput",
            Self::Git(_) => "git",
            Self::Conflict(_) => "conflict",
            Self::Unsupported(_) => "unsupported",
            Self::Internal(_) => "internal",
        }
    }
}

impl Serialize for AppError {
    fn serialize<S: Serializer>(&self, serializer: S) -> Result<S::Ok, S::Error> {
        let mut state = serializer.serialize_struct("AppError", 2)?;
        state.serialize_field("kind", self.kind())?;
        state.serialize_field("message", &self.to_string())?;
        state.end()
    }
}

impl From<git2::Error> for AppError {
    fn from(error: git2::Error) -> Self {
        Self::Git(error.message().to_owned())
    }
}

pub type AppResult<T> = Result<T, AppError>;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn serializes_as_kind_and_message() {
        let err = AppError::NotFound("a.txt".into());
        let json = serde_json::to_value(&err).unwrap();
        assert_eq!(json["kind"], "notFound");
        assert_eq!(json["message"], "Not found: a.txt");
    }

    #[test]
    fn io_error_maps_to_io_kind() {
        let err: AppError = std::io::Error::other("disk").into();
        assert_eq!(err.kind(), "io");
    }
}
