//! Tauri commands, split into modules by area (fs.rs, git.rs, review.rs...).
//! Every command returns `AppResult<T>` and is registered in `generate_handler!` in `lib.rs`.
//! To add a new command, see `.claude/skills/add-tauri-command`.

pub mod agent;
pub mod app_state;
pub mod branches;
pub mod claude;
pub mod clipboard;
pub mod conversation;
pub mod entries;
pub mod persistence;
pub mod project;
pub mod rules;
pub mod staging;
pub mod terminal;
pub mod windows;
