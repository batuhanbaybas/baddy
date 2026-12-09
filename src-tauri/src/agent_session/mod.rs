//! Running a conversation with the agent: one long-lived ACP session per workspace.
//!
//! The first message of a workspace starts the agent (a subprocess) and opens a session in the project folder;
//! later messages reuse it, so the agent keeps its context. While a turn runs, what the agent does is streamed
//! to the UI as [`AgentEvent`]s, and every permission the agent asks for waits for the user's answer. The agent
//! edits files itself (baddy offers no file-system or terminal capability), so the user's decision on each
//! permission request is what keeps baddy a review tool. Nothing here writes user files.

mod events;
#[cfg(test)]
mod fake_agent;
mod mapping;
mod model_choice;
mod run;
mod sessions;
#[cfg(test)]
mod tests;

pub use events::{AgentEvent, EventSink, Turn, TurnResult};
pub use sessions::AgentSessions;
