pub mod acp;
pub mod agent_session;
pub mod changes;
pub mod claude_account;
pub mod commands;
pub mod error;
pub mod executables;
pub mod files;
pub mod persistence;
pub mod projects;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        // Used from Rust only (commands::project); the webview gets no dialog permission.
        .plugin(tauri_plugin_dialog::init())
        // Used from Rust only (commands::clipboard); the webview gets no clipboard permission.
        .plugin(tauri_plugin_clipboard_manager::init())
        .manage(projects::ProjectRegistry::default())
        .manage(commands::agent::SignInControl::default())
        .manage(agent_session::AgentSessions::new(
            commands::agent::claude_launch(),
        ))
        .invoke_handler(tauri::generate_handler![
            commands::agent::list_agents,
            commands::agent::list_agent_models,
            commands::agent::claude_account,
            commands::agent::claude_sign_in,
            commands::agent::cancel_claude_sign_in,
            commands::agent::claude_sign_out,
            commands::agent::answer_agent_permission,
            commands::agent::cancel_agent_turn,
            commands::agent::reset_agent_conversation,
            commands::agent::send_agent_message,
            commands::clipboard::copy_to_clipboard,
            commands::persistence::load_app_state,
            commands::persistence::save_app_state,
            commands::persistence::load_review,
            commands::persistence::save_review,
            commands::project::pick_project_folder,
            commands::project::forget_project,
            commands::project::list_project_directory,
            commands::project::read_project_file,
            commands::project::write_project_file,
            commands::project::list_project_changes,
            commands::project::read_base_file,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
