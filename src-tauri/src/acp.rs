//! Talking to an agent over the Agent Client Protocol (ACP, <https://agentclientprotocol.com>): JSON-RPC 2.0
//! on the agent's standard input and output, with `agent-client-protocol` doing the framing.
//!
//! For now this only checks that a program really is an ACP agent: start it, run the `initialize`
//! handshake, read what it says about itself and stop it. The same connection later carries sessions
//! and prompts (`session/new`, `session/prompt`, streamed `session/update`s).

use std::time::Duration;

use agent_client_protocol::schema::ProtocolVersion;
use agent_client_protocol::v1::ConnectionTo;
use agent_client_protocol::v1::schema::{AuthMethod, InitializeRequest};
use agent_client_protocol::{AcpAgent, AcpAgentConfig, Agent, Client};
use serde::Serialize;

use crate::error::{AppError, AppResult};
use std::collections::BTreeMap;

/// How to start an agent: a program, its arguments and extra environment variables.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LaunchSpec {
    pub command: String,
    pub args: Vec<String>,
    pub env: BTreeMap<String, String>,
}

/// What an agent said about itself in the handshake (`AgentProbe` in src/shared/types/agent.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct AgentProbe {
    pub agent_name: Option<String>,
    pub agent_version: Option<String>,
    /// The ACP version both sides agreed on.
    pub protocol_version: String,
    /// Names of the ways to sign in, when the agent needs it.
    pub auth_methods: Vec<String>,
    pub can_load_session: bool,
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

fn auth_method_name(method: &AuthMethod) -> String {
    match method {
        AuthMethod::Terminal(terminal) => terminal.name.clone(),
        AuthMethod::Agent(agent) => agent.name.clone(),
        _ => "Other".into(),
    }
}

/// Starts the agent, runs `initialize` and stops it. The first start of a package fetched with `npx` can
/// take a while, hence the generous `limit`; the process is killed when this returns or times out.
pub async fn probe(launch: &LaunchSpec, limit: Duration) -> AppResult<AgentProbe> {
    let handshake = Client.v1().connect_with(
        agent_for(launch),
        |connection: ConnectionTo<Agent>| async move {
            let response = connection
                .send_request(InitializeRequest::new(ProtocolVersion::V1))
                .block_task()
                .await?;
            Ok(AgentProbe {
                agent_name: response
                    .agent_info
                    .as_ref()
                    .map(|info| info.title.clone().unwrap_or_else(|| info.name.clone())),
                agent_version: response
                    .agent_info
                    .as_ref()
                    .map(|info| info.version.clone()),
                protocol_version: format!("{:?}", response.protocol_version),
                auth_methods: response.auth_methods.iter().map(auth_method_name).collect(),
                can_load_session: response.agent_capabilities.load_session,
            })
        },
    );
    match tokio::time::timeout(limit, handshake).await {
        Ok(result) => result.map_err(|error| {
            AppError::Internal(format!("the agent did not complete the handshake: {error}"))
        }),
        Err(_) => Err(AppError::Internal(format!(
            "the agent did not answer within {} seconds",
            limit.as_secs()
        ))),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A stand-in agent: answers `initialize` the way an ACP agent does, then waits until its input closes.
    const FAKE_AGENT: &str = r#"
import json, sys
for line in sys.stdin:
    request = json.loads(line)
    if request.get("method") == "initialize":
        result = {
            "protocolVersion": 1,
            "agentCapabilities": {"loadSession": True},
            "authMethods": [{"id": "login", "name": "Sign in with Acme"}],
            "agentInfo": {"name": "acme-agent", "title": "Acme Agent", "version": "1.2.3"},
        }
        print(json.dumps({"jsonrpc": "2.0", "id": request["id"], "result": result}), flush=True)
"#;

    fn python(script: &str) -> LaunchSpec {
        LaunchSpec {
            command: "python3".into(),
            args: vec!["-c".into(), script.into()],
            env: BTreeMap::new(),
        }
    }

    #[tokio::test]
    async fn reads_what_an_agent_says_about_itself() {
        let probe = probe(&python(FAKE_AGENT), Duration::from_secs(20))
            .await
            .unwrap();
        assert_eq!(probe.agent_name.as_deref(), Some("Acme Agent"));
        assert_eq!(probe.agent_version.as_deref(), Some("1.2.3"));
        assert_eq!(probe.auth_methods, ["Sign in with Acme"]);
        assert!(probe.can_load_session);
    }

    #[tokio::test]
    async fn a_program_that_is_not_an_agent_is_an_error() {
        let result = probe(&python("print('hello')"), Duration::from_secs(20)).await;
        assert!(result.is_err());
    }

    #[tokio::test]
    async fn a_silent_program_times_out() {
        let result = probe(
            &python("import time; time.sleep(30)"),
            Duration::from_millis(500),
        )
        .await;
        assert_eq!(result.unwrap_err().kind(), "internal");
    }

    #[tokio::test]
    async fn a_missing_program_is_an_error() {
        let launch = LaunchSpec {
            command: "definitely-not-installed-xyz".into(),
            args: vec![],
            env: BTreeMap::new(),
        };
        assert!(probe(&launch, Duration::from_secs(5)).await.is_err());
    }
}
