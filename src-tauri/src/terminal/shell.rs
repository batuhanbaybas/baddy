//! Which shell the terminal starts.

/// The user's shell from `$SHELL`, or a sensible default for the platform when it is not set. A Dock-started app
/// can lack `$SHELL`, hence the fallback.
pub fn shell_program(env_shell: Option<&str>) -> String {
    match env_shell.map(str::trim) {
        Some(shell) if !shell.is_empty() => shell.to_string(),
        _ if cfg!(windows) => "powershell.exe".to_string(),
        _ if cfg!(target_os = "macos") => "/bin/zsh".to_string(),
        _ => "/bin/sh".to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn uses_the_users_shell_when_set() {
        assert_eq!(
            shell_program(Some("/opt/homebrew/bin/fish")),
            "/opt/homebrew/bin/fish"
        );
    }

    #[test]
    fn falls_back_when_the_variable_is_missing_or_blank() {
        assert!(!shell_program(None).is_empty());
        assert_eq!(shell_program(Some("  ")), shell_program(None));
    }
}
