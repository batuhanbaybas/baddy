//! The user's own Claude account, through the Claude Code CLI they installed (`claude auth ...`).
//!
//! baddy provides no account and no credentials: signing in runs `claude auth login`, which opens the browser
//! and stores the login in the CLI's own place; baddy only reads the status (`claude auth status --json`) and
//! never sees a password or token. The same login is what the Claude ACP adapter uses later to run the agent.

mod account;
mod cli;

pub use account::{AccountState, ClaudeAccount, SignInMethod, parse_status};
pub(crate) use cli::run;
pub use cli::{SIGN_IN_LIMIT, claude_program, sign_in, sign_out, status};
