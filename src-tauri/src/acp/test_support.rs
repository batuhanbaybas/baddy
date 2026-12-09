//! A stand-in ACP agent written in Python, for the tests of this module.

use std::collections::BTreeMap;

use super::LaunchSpec;

/// A stand-in agent: answers `initialize` the way an ACP agent does, then waits until its input closes.
pub(super) const FAKE_AGENT: &str = r#"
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

pub(super) fn python(script: &str) -> LaunchSpec {
    LaunchSpec {
        command: "python3".into(),
        args: vec!["-c".into(), script.into()],
        env: BTreeMap::new(),
    }
}
