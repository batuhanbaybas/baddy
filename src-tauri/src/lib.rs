pub mod acp;
pub mod agent_session;
pub mod agents;
pub mod app_menu;
pub mod changes;
pub mod claude_account;
pub mod claude_agent;
pub mod commands;
pub mod error;
pub mod executables;
pub mod files;
pub mod persistence;
pub mod projects;
pub mod staging;
pub mod terminal;
pub mod windows;
pub mod worktrees;

use tauri::Manager;

/// A closed window frees its project. Its agent turns are stopped: nobody is left to answer their questions.
fn on_window_event(window: &tauri::Window, event: &tauri::WindowEvent) {
    if !matches!(event, tauri::WindowEvent::Destroyed) {
        return;
    }
    let released = window
        .state::<windows::ProjectWindows>()
        .release(window.label());
    if let Ok(Some(project)) = released
        && let Some(path) = project.folder_path
    {
        window
            .state::<agent_session::AgentSessions>()
            .reset_project(std::path::Path::new(&path));
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .menu(app_menu::build)
        .on_menu_event(app_menu::on_event)
        .plugin(tauri_plugin_opener::init())
        // Used from Rust only (commands::project); the webview gets no dialog permission.
        .plugin(tauri_plugin_dialog::init())
        // Used from Rust only (commands::clipboard); the webview gets no clipboard permission.
        .plugin(tauri_plugin_clipboard_manager::init())
        .manage(projects::ProjectRegistry::default())
        .manage(commands::app_state::StateLock::default())
        .manage(windows::ProjectWindows::default())
        .on_window_event(on_window_event)
        .manage(commands::claude::SignInControl::default())
        .manage(terminal::TerminalSessions::default())
        .manage(agent_session::AgentSessions::new(
            claude_agent::claude_launch(),
        ))
        .invoke_handler(tauri::generate_handler![
            commands::agent::list_agents,
            commands::agent::list_agent_models,
            commands::claude::claude_account,
            commands::claude::claude_sign_in,
            commands::claude::cancel_claude_sign_in,
            commands::claude::claude_sign_out,
            commands::conversation::answer_agent_permission,
            commands::conversation::cancel_agent_turn,
            commands::conversation::reset_agent_conversation,
            commands::conversation::send_agent_message,
            commands::clipboard::copy_to_clipboard,
            commands::app_state::load_app_state,
            commands::app_state::save_app_state,
            commands::windows::open_project_window,
            commands::windows::window_project,
            commands::windows::release_project_window,
            commands::persistence::load_review,
            commands::persistence::save_review,
            commands::persistence::load_chats,
            commands::persistence::save_chats,
            commands::rules::load_rules,
            commands::rules::save_rules,
            commands::project::pick_project_folder,
            commands::project::pick_clone_destination,
            commands::project::clone_project,
            commands::project::forget_project,
            commands::project::list_project_directory,
            commands::project::read_project_file,
            commands::project::write_project_file,
            commands::project::list_project_changes,
            commands::project::read_base_file,
            commands::staging::git_status_of_project,
            commands::staging::stage_files_of_project,
            commands::staging::unstage_files_of_project,
            commands::staging::commit_staged_of_project,
            commands::staging::push_project,
            commands::branches::list_project_branches,
            commands::terminal::open_terminal,
            commands::terminal::write_terminal,
            commands::terminal::resize_terminal,
            commands::terminal::close_terminal,
            commands::terminal::detach_terminal,
            commands::branches::create_project_branch,
            commands::branches::switch_project_branch,
            commands::branches::delete_project_branch,
            commands::staging::suggest_commit_message,
            commands::staging::revert_project_files,
            commands::entries::create_project_file,
            commands::entries::create_project_folder,
            commands::entries::move_project_entry,
            commands::entries::rename_project_entry,
            commands::entries::duplicate_project_entry,
            commands::entries::delete_project_entry,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
