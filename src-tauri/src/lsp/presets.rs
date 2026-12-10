//! The language servers that come with baddy. Each still has to be turned on by the user.

use super::catalog::{LanguageServer, ServerLanguage};

fn preset(
    id: &str,
    name: &str,
    command: &str,
    args: &[&str],
    languages: &[(&str, &[&str])],
    hint: &str,
) -> LanguageServer {
    LanguageServer {
        id: id.to_owned(),
        name: name.to_owned(),
        command: command.to_owned(),
        args: args.iter().map(|arg| (*arg).to_owned()).collect(),
        languages: languages
            .iter()
            .map(|(language, extensions)| ServerLanguage {
                id: (*language).to_owned(),
                extensions: extensions.iter().map(|ext| (*ext).to_owned()).collect(),
            })
            .collect(),
        install_hint: Some(hint.to_owned()),
    }
}

pub fn presets() -> Vec<LanguageServer> {
    vec![
        preset(
            "typescript",
            "TypeScript and JavaScript",
            "typescript-language-server",
            &["--stdio"],
            &[
                ("typescript", &["ts", "mts", "cts"]),
                ("typescriptreact", &["tsx"]),
                ("javascript", &["js", "mjs", "cjs"]),
                ("javascriptreact", &["jsx"]),
            ],
            "npm install -g typescript-language-server typescript",
        ),
        preset(
            "rust",
            "Rust",
            "rust-analyzer",
            &[],
            &[("rust", &["rs"])],
            "rustup component add rust-analyzer",
        ),
        preset(
            "python",
            "Python",
            "pyright-langserver",
            &["--stdio"],
            &[("python", &["py", "pyi"])],
            "npm install -g pyright",
        ),
        preset(
            "go",
            "Go",
            "gopls",
            &[],
            &[("go", &["go"])],
            "go install golang.org/x/tools/gopls@latest",
        ),
    ]
}
