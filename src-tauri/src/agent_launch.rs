//! How baddy starts an agent: the provider's ACP command, found on this computer, with a search path that reaches
//! `node` and the agent's own CLI.

use crate::acp::LaunchSpec;
use crate::agents::{Provider, provider};
use crate::executables::{find_executable, search_dirs};

/// Whether the program that runs the agent (`npx` or the agent's own CLI) was found on this computer.
pub fn is_installed(provider: &Provider) -> bool {
    find_executable(provider.runner.program(), &search_dirs()).is_some()
}

/// The command that starts `provider`'s agent. `npx` packages are pinned to the version baddy was checked against
/// (downloaded the first time); the agent uses the user's own login.
pub fn launch_for(provider: &Provider) -> LaunchSpec {
    let dirs = search_dirs();
    let program = provider.runner.program();
    let command = find_executable(program, &dirs)
        .map_or_else(|| program.to_owned(), |path| path.display().to_string());
    // The adapter starts `node` and the agent's CLI: give it the same search path as baddy's own lookups.
    let env = std::env::join_paths(&dirs)
        .ok()
        .and_then(|path| path.into_string().ok())
        .map(|path| [("PATH".to_owned(), path)].into())
        .unwrap_or_default();
    LaunchSpec {
        command,
        args: provider.runner.args(),
        env,
    }
}

/// The launch command for an agent id, or `None` for an agent baddy does not know.
pub fn launch_for_id(agent_id: &str) -> Option<LaunchSpec> {
    provider(agent_id).map(launch_for)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn claude_runs_through_a_pinned_adapter_package() {
        let launch = launch_for_id("claude-code").unwrap();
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

    #[test]
    fn other_agents_get_their_own_command_line() {
        let opencode = launch_for_id("opencode").unwrap();
        assert!(opencode.command.ends_with("opencode"));
        assert_eq!(opencode.args, ["acp"]);
        assert!(launch_for_id("nope").is_none());
    }
}
