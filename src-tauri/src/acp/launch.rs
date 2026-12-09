//! How to start an agent: the program, its arguments and the environment it runs in.

use std::collections::BTreeMap;

use agent_client_protocol::{AcpAgent, AcpAgentConfig};

/// How to start an agent: a program, its arguments and extra environment variables.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LaunchSpec {
    pub command: String,
    pub args: Vec<String>,
    pub env: BTreeMap<String, String>,
}

pub fn agent_for(launch: &LaunchSpec) -> AcpAgent {
    AcpAgent::new(
        AcpAgentConfig::new(&launch.command)
            .args(launch.args.iter().cloned())
            .envs(
                launch
                    .env
                    .iter()
                    .map(|(name, value)| (name.clone(), value.clone())),
            ),
    )
}
