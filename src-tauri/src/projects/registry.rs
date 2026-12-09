//! The set of project roots the user opened: the security boundary for disk access.

use std::collections::HashSet;
use std::path::{Path, PathBuf};
use std::sync::Mutex;

use crate::error::{AppError, AppResult};

#[derive(Debug, Default)]
pub struct ProjectRegistry {
    roots: Mutex<HashSet<PathBuf>>,
}

impl ProjectRegistry {
    pub fn register(&self, root: PathBuf) -> AppResult<()> {
        self.lock()?.insert(root);
        Ok(())
    }

    /// Forgets a root (the project was removed in the UI); its folder can no longer be read.
    pub fn unregister(&self, root: &Path) -> AppResult<()> {
        self.lock()?.remove(root);
        Ok(())
    }

    /// Whether `root` is exactly a registered project root. Expects a canonical path.
    pub fn is_root(&self, root: &Path) -> AppResult<bool> {
        Ok(self.lock()?.contains(root))
    }

    /// Whether `path` is a registered root or inside one. Expects canonical (absolute, resolved) paths.
    pub fn contains(&self, path: &Path) -> AppResult<bool> {
        Ok(self.lock()?.iter().any(|root| path.starts_with(root)))
    }

    fn lock(&self) -> AppResult<std::sync::MutexGuard<'_, HashSet<PathBuf>>> {
        self.roots
            .lock()
            .map_err(|_| AppError::Internal("project registry lock poisoned".into()))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn registry_contains_roots_and_their_descendants_only() {
        let registry = ProjectRegistry::default();
        registry.register(PathBuf::from("/work/app")).unwrap();
        assert!(registry.contains(Path::new("/work/app")).unwrap());
        assert!(
            registry
                .contains(Path::new("/work/app/src/main.rs"))
                .unwrap()
        );
        assert!(!registry.contains(Path::new("/work/application")).unwrap());
        assert!(!registry.contains(Path::new("/work")).unwrap());
    }

    #[test]
    fn registry_matches_exact_roots_and_forgets_them() {
        let registry = ProjectRegistry::default();
        registry.register(PathBuf::from("/work/app")).unwrap();
        assert!(registry.is_root(Path::new("/work/app")).unwrap());
        assert!(!registry.is_root(Path::new("/work/app/src")).unwrap());
        registry.unregister(Path::new("/work/app")).unwrap();
        assert!(!registry.is_root(Path::new("/work/app")).unwrap());
        assert!(!registry.contains(Path::new("/work/app/src")).unwrap());
    }
}
