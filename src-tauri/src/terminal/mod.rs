//! The terminal panel's shell: one pseudo-terminal per workspace, started in the workspace's folder with the
//! user's own shell, so it behaves like the terminal they already use. baddy only carries bytes between the
//! panel and the shell; the user types every command themselves.

mod chunker;
mod output;
mod sessions;
mod shell;

pub use chunker::Utf8Chunker;
pub use sessions::{TerminalSessions, valid_terminal_id};
