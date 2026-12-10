//! Language servers (LSP): the programs that tell the editor what code means (types, definitions, errors).
//!
//! baddy runs a server only when the user turned it on in Settings, for the project they are reviewing, and only
//! from the built-in presets or servers the user added themselves (`catalog`, `settings`): a project can never
//! supply a command. `process` runs one server and moves whole JSON messages between it and the webview, which
//! speaks the protocol (`@codemirror/lsp-client`); `framing` adds and strips the `Content-Length` headers.

mod catalog;
mod framing;
mod presets;
mod process;
mod sessions;
mod settings;
#[cfg(test)]
mod tests;

pub use catalog::{LanguageServer, ServerEntry, ServerLanguage};
pub use process::{EventSink, LspEvent};
pub use sessions::LspSessions;
pub use settings::{LspSettingsFile, entries, read_settings, write_settings};
