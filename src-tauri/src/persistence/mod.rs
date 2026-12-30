//! What survives a restart: the app's own state (projects, workspaces, open files; in the app data
//! folder) each workspace's review (comments; in `<project>/.baddy/reviews/`) and its chats with the agent (`.baddy/chats/`). Both are versioned JSON,
//! written atomically (temporary file + rename). Pure file logic lives here; the commands are in
//! `commands/persistence.rs`.

mod app_state;
mod chats;
mod merge;
mod review;
mod rules;
mod store;

pub use app_state::{
    AppStateFile, StoredProject, StoredWorkspace, read_app_state, write_app_state,
};
pub use chats::{ChatsFile, read_chats, write_chats};
pub use merge::merge_app_state;
pub use review::{ReviewFile, ReviewSession, ensure_session_id, read_review, write_review};
pub use rules::{Rule, RulesFile, instructions_for, read_rules, write_rules};
pub use store::FORMAT_VERSION;
