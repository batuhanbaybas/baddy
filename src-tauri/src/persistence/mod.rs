//! What survives a restart: the app's own state (projects, workspaces, open files; in the app data
//! folder) and each workspace's review (comments; in `<project>/.baddy/reviews/`). Both are versioned JSON,
//! written atomically (temporary file + rename). Pure file logic lives here; the commands are in
//! `commands/persistence.rs`.

mod app_state;
mod review;
mod store;

pub use app_state::{
    AppStateFile, StoredProject, StoredWorkspace, read_app_state, write_app_state,
};
pub use review::{ReviewFile, ReviewSession, ensure_session_id, read_review, write_review};
pub use store::FORMAT_VERSION;
pub(crate) use store::{read_versioned, write_atomic};
