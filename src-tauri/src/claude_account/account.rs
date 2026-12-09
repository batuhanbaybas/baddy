//! What baddy knows about the user's Claude account (state, email, plan) and how it reads it from the CLI's
//! `claude auth status --json` output. No process is started here.

use serde::{Deserialize, Serialize};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub enum AccountState {
    /// The `claude` program was not found on this computer.
    NotInstalled,
    SignedOut,
    SignedIn,
}

/// Whose account is used: Claude Pro/Max/Team (`claudeai`) or Anthropic Console API billing (`console`).
#[derive(Debug, Clone, Copy, PartialEq, Eq, Deserialize)]
#[serde(rename_all = "camelCase")]
pub enum SignInMethod {
    Claudeai,
    Console,
}

/// What the UI shows (`ClaudeAccount` in src/shared/types/agent.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ClaudeAccount {
    pub state: AccountState,
    pub email: Option<String>,
    /// "Claude Pro", "Claude Max", "Anthropic Console"...
    pub plan: Option<String>,
}

impl ClaudeAccount {
    pub(super) fn without_login(state: AccountState) -> Self {
        Self {
            state,
            email: None,
            plan: None,
        }
    }
}

fn plan_label(auth_method: &str, subscription: Option<&str>) -> String {
    if auth_method != "claude.ai" {
        return "Anthropic Console".into();
    }
    match subscription.filter(|name| !name.is_empty()) {
        Some(name) => {
            let mut chars = name.chars();
            let first: String = chars
                .next()
                .map(|c| c.to_uppercase().collect())
                .unwrap_or_default();
            format!("Claude {first}{}", chars.as_str())
        }
        None => "Claude".into(),
    }
}

/// Reads the JSON of `claude auth status --json`. Output that is not that JSON means signed out.
pub fn parse_status(json: &str) -> ClaudeAccount {
    let Ok(value) = serde_json::from_str::<serde_json::Value>(json) else {
        return ClaudeAccount::without_login(AccountState::SignedOut);
    };
    if value.get("loggedIn").and_then(serde_json::Value::as_bool) != Some(true) {
        return ClaudeAccount::without_login(AccountState::SignedOut);
    }
    let text = |key: &str| value.get(key).and_then(serde_json::Value::as_str);
    ClaudeAccount {
        state: AccountState::SignedIn,
        email: text("email").map(str::to_owned),
        plan: Some(plan_label(
            text("authMethod").unwrap_or(""),
            text("subscriptionType"),
        )),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn reads_a_signed_in_subscription() {
        let account = parse_status(
            r#"{"loggedIn":true,"authMethod":"claude.ai","email":"a@b.c","subscriptionType":"pro"}"#,
        );
        assert_eq!(account.state, AccountState::SignedIn);
        assert_eq!(account.email.as_deref(), Some("a@b.c"));
        assert_eq!(account.plan.as_deref(), Some("Claude Pro"));
    }

    #[test]
    fn reads_console_and_missing_plans() {
        let console = parse_status(r#"{"loggedIn":true,"authMethod":"console"}"#);
        assert_eq!(console.plan.as_deref(), Some("Anthropic Console"));
        let bare = parse_status(r#"{"loggedIn":true,"authMethod":"claude.ai"}"#);
        assert_eq!(bare.plan.as_deref(), Some("Claude"));
    }

    #[test]
    fn anything_else_is_signed_out() {
        for json in [
            r#"{"loggedIn":false}"#,
            "not json",
            "",
            r#"{"loggedIn":"yes"}"#,
        ] {
            let account = parse_status(json);
            assert_eq!(
                (account.state, account.email),
                (AccountState::SignedOut, None)
            );
        }
    }

    #[test]
    fn serializes_in_camel_case_without_secrets() {
        let json =
            serde_json::to_value(ClaudeAccount::without_login(AccountState::NotInstalled)).unwrap();
        assert_eq!(json["state"], "notInstalled");
        assert!(json["email"].is_null());
    }
}
