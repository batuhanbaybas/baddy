//! The agent providers baddy knows: who makes each one, how it is started over ACP and how the user signs in.
//! Launch commands follow the ACP registry (<https://agentclientprotocol.com/overview/agents>); npm packages are
//! pinned to the version they were checked against.

/// How an agent is started.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Runner {
    /// An npm package run with `npx -y` (downloaded on first use; needs Node).
    Npx {
        package: &'static str,
        args: &'static [&'static str],
    },
    /// A program the user installed themselves.
    Program {
        program: &'static str,
        args: &'static [&'static str],
    },
}

impl Runner {
    /// The program that must be on this computer to start the agent.
    pub fn program(&self) -> &'static str {
        match self {
            Self::Npx { .. } => "npx",
            Self::Program { program, .. } => program,
        }
    }

    /// The arguments after the program.
    pub fn args(&self) -> Vec<String> {
        match self {
            Self::Npx { package, args } => ["-y", package]
                .iter()
                .chain(args.iter())
                .map(|arg| (*arg).to_owned())
                .collect(),
            Self::Program { args, .. } => args.iter().map(|arg| (*arg).to_owned()).collect(),
        }
    }
}

/// How the user connects their own account. baddy never sees a password or token in either case.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum SignIn {
    /// baddy signs in through the `claude` CLI (the Agents page has buttons for it).
    ClaudeAccount,
    /// The user installs the agent's CLI and signs in once in a terminal; the agent reads that login.
    Terminal {
        install: &'static str,
        sign_in: &'static str,
        docs_url: &'static str,
        /// What baddy can run for the user: the CLI's browser sign-in (`None` when the CLI needs a real terminal)
        /// and a status command whose exit code 0 means signed in (`None` when the CLI has none).
        cli: CliLogin,
    },
}

/// The agent CLI's own login commands, run by baddy from the Agents page. baddy never sees the credentials.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct CliLogin {
    pub program: &'static str,
    pub login: Option<&'static [&'static str]>,
    pub status: Option<&'static [&'static str]>,
}

const NO_CLI_LOGIN: CliLogin = CliLogin {
    program: "",
    login: None,
    status: None,
};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Provider {
    pub id: &'static str,
    pub name: &'static str,
    pub maker: &'static str,
    pub runner: Runner,
    pub sign_in: SignIn,
}

/// Every provider, in the order the Agents page lists them. Claude Code comes first: it is the default agent.
pub const PROVIDERS: &[Provider] = &[
    Provider {
        id: "claude-code",
        name: "Claude Code",
        maker: "Anthropic",
        runner: Runner::Npx {
            package: "@agentclientprotocol/claude-agent-acp@0.115.1",
            args: &[],
        },
        sign_in: SignIn::ClaudeAccount,
    },
    Provider {
        id: "codex",
        name: "Codex",
        maker: "OpenAI",
        runner: Runner::Npx {
            package: "@agentclientprotocol/codex-acp@2.13.0",
            args: &[],
        },
        sign_in: SignIn::Terminal {
            install: "npm install -g @openai/codex",
            sign_in: "codex login",
            docs_url: "https://developers.openai.com/codex/cli",
            cli: CliLogin {
                program: "codex",
                login: Some(&["login"]),
                status: Some(&["login", "status"]),
            },
        },
    },
    Provider {
        id: "gemini-cli",
        name: "Gemini CLI",
        maker: "Google",
        runner: Runner::Npx {
            package: "@google/gemini-cli@0.73.0",
            args: &["--acp"],
        },
        sign_in: SignIn::Terminal {
            install: "npm install -g @google/gemini-cli",
            sign_in: "gemini",
            docs_url: "https://github.com/google-gemini/gemini-cli",
            cli: NO_CLI_LOGIN,
        },
    },
    Provider {
        id: "github-copilot",
        name: "GitHub Copilot",
        maker: "GitHub",
        runner: Runner::Npx {
            package: "@github/copilot@1.0.124",
            args: &["--acp"],
        },
        sign_in: SignIn::Terminal {
            install: "npm install -g @github/copilot",
            sign_in: "copilot",
            docs_url: "https://docs.github.com/en/copilot/how-tos/use-copilot-agents/use-copilot-cli",
            cli: CliLogin {
                program: "copilot",
                login: Some(&["login"]),
                status: None,
            },
        },
    },
    Provider {
        id: "cursor",
        name: "Cursor",
        maker: "Anysphere",
        runner: Runner::Program {
            program: "cursor-agent",
            args: &["acp"],
        },
        sign_in: SignIn::Terminal {
            install: "curl https://cursor.com/install -fsS | bash",
            sign_in: "cursor-agent login",
            docs_url: "https://cursor.com/docs/cli/overview",
            cli: CliLogin {
                program: "cursor-agent",
                login: Some(&["login"]),
                status: None,
            },
        },
    },
    Provider {
        id: "opencode",
        name: "OpenCode",
        maker: "SST",
        runner: Runner::Program {
            program: "opencode",
            args: &["acp"],
        },
        sign_in: SignIn::Terminal {
            install: "curl -fsSL https://opencode.ai/install | bash",
            sign_in: "opencode auth login",
            docs_url: "https://opencode.ai/docs",
            cli: NO_CLI_LOGIN,
        },
    },
];

pub fn provider(id: &str) -> Option<&'static Provider> {
    PROVIDERS.iter().find(|provider| provider.id == id)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn npx_runners_pin_their_package_and_skip_the_install_prompt() {
        for provider in PROVIDERS {
            if let Runner::Npx { package, .. } = provider.runner {
                let version = package.rsplit_once('@').map(|(_, version)| version);
                assert!(
                    version.is_some_and(|v| v.chars().next().is_some_and(|c| c.is_ascii_digit())),
                    "{package}"
                );
                assert_eq!(provider.runner.args()[0], "-y");
            }
        }
    }

    #[test]
    fn runners_build_their_command_lines() {
        let gemini = provider("gemini-cli").unwrap().runner;
        assert_eq!(gemini.program(), "npx");
        assert_eq!(gemini.args(), ["-y", "@google/gemini-cli@0.73.0", "--acp"]);
        let opencode = provider("opencode").unwrap().runner;
        assert_eq!(opencode.program(), "opencode");
        assert_eq!(opencode.args(), ["acp"]);
        assert!(provider("nope").is_none());
    }
}
