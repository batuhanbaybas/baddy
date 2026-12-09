//! Talking to an agent over the Agent Client Protocol (ACP, <https://agentclientprotocol.com>): JSON-RPC 2.0
//! on the agent's standard input and output, with `agent-client-protocol` doing the framing.
//!
//! For now this only checks that a program really is an ACP agent: start it, run the `initialize`
//! handshake, read what it says about itself and stop it. The same connection later carries sessions
//! and prompts (`session/new`, `session/prompt`, streamed `session/update`s).

mod launch;
mod models;
mod probe;
#[cfg(test)]
mod test_support;

pub use launch::{LaunchSpec, agent_for};
pub use models::{ListedModel, model_options, probe_models};
pub use probe::{AgentProbe, probe};
