//! How baddy starts the Claude agent: Claude Code's ACP adapter, run with `npx` and the user's own Claude login.

use crate::acp::LaunchSpec;
use crate::executables::{find_executable, search_dirs};

/// The Claude agent through its ACP adapter, pinned to the version this was written against. `npx` runs it
/// (downloading it the first time); the adapter needs Node 22 or newer and uses the user's own Claude login.
pub fn claude_launch() -> LaunchSpec {
    let dirs = search_dirs();
    let npx = find_executable("npx", &dirs)
        .map_or_else(|| "npx".to_owned(), |path| path.display().to_string());
    // The adapter starts `node` and the Claude CLI: give it the same search path as baddy's own lookups.
    let env = std::env::join_paths(&dirs)
        .ok()
        .and_then(|path| path.into_string().ok())
        .map(|path| [("PATH".to_owned(), path)].into())
        .unwrap_or_default();
    LaunchSpec {
        command: npx,
        args: vec![
            "-y".into(),
            "@agentclientprotocol/claude-agent-acp@0.115.1".into(),
        ],
        env,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn claude_runs_through_a_pinned_adapter_package() {
        let launch = claude_launch();
        assert!(launch.command.ends_with("npx"));
        let package = launch
            .args
            .iter()
            .find(|arg| !arg.starts_with('-'))
            .unwrap();
        assert!(
            package.starts_with("@agentclientprotocol/claude-agent-acp@"),
            "{package}"
        );
    }
}
