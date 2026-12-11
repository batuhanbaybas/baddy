//! The agents baddy can talk to and the messages it sends them: the built-in catalog, the shapes shared with the
//! frontend (they match `src/shared/types/agent.ts` field by field) and the validation of a message. Pure
//! logic, no process or UI; the Tauri commands are in `commands/agent.rs` and `commands/conversation.rs`.

mod catalog;
mod providers;
mod types;
mod validate;

pub use catalog::agent_catalog;
pub use providers::{CliLogin, PROVIDERS, Provider, Runner, SignIn, provider};
pub use types::{Agent, AgentMessage, AgentMode, AgentModel, Connection};
pub use validate::validate_message;
