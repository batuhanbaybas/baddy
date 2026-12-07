//! Uygulamanın tek hata tipi. Frontend'e `{ kind, message }` olarak serialize edilir
//! ve `src/shared/types/error.ts` içindeki `AppError` ile birebir eşleşir.

use serde::{Serialize, Serializer, ser::SerializeStruct};

#[derive(Debug, thiserror::Error)]
pub enum AppError {
    #[error("Dosya sistemi hatası: {0}")]
    Io(#[from] std::io::Error),

    #[error("Geçersiz yol: {0}")]
    InvalidPath(String),

    #[error("Yol workspace dışında: {0}")]
    OutsideWorkspace(String),

    #[error("Bulunamadı: {0}")]
    NotFound(String),

    #[error("İç hata: {0}")]
    Internal(String),
}

impl AppError {
    /// TS tarafındaki `AppErrorKind` ile aynı değerler.
    pub fn kind(&self) -> &'static str {
        match self {
            Self::Io(_) => "io",
            Self::InvalidPath(_) => "invalidPath",
            Self::OutsideWorkspace(_) => "outsideWorkspace",
            Self::NotFound(_) => "notFound",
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

pub type AppResult<T> = Result<T, AppError>;

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn serializes_as_kind_and_message() {
        let err = AppError::NotFound("a.txt".into());
        let json = serde_json::to_value(&err).unwrap();
        assert_eq!(json["kind"], "notFound");
        assert_eq!(json["message"], "Bulunamadı: a.txt");
    }

    #[test]
    fn io_error_maps_to_io_kind() {
        let err: AppError = std::io::Error::other("disk").into();
        assert_eq!(err.kind(), "io");
    }
}
