//! Opening local project folders. The native folder picker runs here (not in the webview), so the
//! frontend needs no dialog permission and only ever receives an inspected, registered path.

use tauri::{AppHandle, State};
use tauri_plugin_dialog::DialogExt;

use std::path::{Path, PathBuf};

use crate::changes::{BaseFile, ProjectChanges, base_file, changed_files};
use crate::error::{AppError, AppResult};
use crate::files::{DirectoryEntry, FileContent, list_directory, read_file, write_text_file};
use crate::projects::{LocalProject, ProjectRegistry, clone_repository, inspect_folder};

/// Shows the OS folder picker; returns `None` when the user cancels. The picked folder (its git root,
/// if inside a repository) is registered as a project, which allows later commands to read inside it.
#[tauri::command]
pub async fn pick_project_folder(
    app: AppHandle,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<Option<LocalProject>> {
    // An async command does not run on the main thread, so the blocking picker is safe here.
    let Some(picked) = app
        .dialog()
        .file()
        .set_title("Open project")
        .blocking_pick_folder()
    else {
        return Ok(None);
    };
    let folder = picked
        .into_path()
        .map_err(|error| AppError::InvalidPath(error.to_string()))?;
    let project = inspect_folder(&folder)?;
    registry.register(project.path.clone().into())?;
    Ok(Some(project))
}

/// Shows the OS folder picker for where a clone should go; returns the folder, or `None` when cancelled.
/// Nothing is registered: the folder only becomes a project once the clone into it succeeded.
#[tauri::command]
pub async fn pick_clone_destination(app: AppHandle) -> AppResult<Option<String>> {
    let Some(picked) = app
        .dialog()
        .file()
        .set_title("Choose where to save the repository")
        .blocking_pick_folder()
    else {
        return Ok(None);
    };
    let folder = picked
        .into_path()
        .map_err(|error| AppError::InvalidPath(error.to_string()))?;
    Ok(Some(folder.display().to_string()))
}

/// Clones a repository into a new folder inside `destination` (explicit user action) and registers the
/// result as a project. Never overwrites: an existing folder with that name is refused.
#[tauri::command]
pub async fn clone_project(
    url: String,
    destination: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<LocalProject> {
    let cloned = tauri::async_runtime::spawn_blocking(move || {
        clone_repository(&url, Path::new(&destination))
    })
    .await
    .map_err(|error| AppError::Internal(error.to_string()))??;
    let project = inspect_folder(&cloned)?;
    registry.register(project.path.clone().into())?;
    Ok(project)
}

/// Stops access to a project's folder after the user removed the project. Nothing on disk changes.
#[tauri::command]
pub fn forget_project(project_path: String, registry: State<'_, ProjectRegistry>) -> AppResult<()> {
    registry.unregister(Path::new(&project_path))
}

/// The direct children of `relative_dir` (empty for the root) in a registered project, for the file tree.
#[tauri::command]
pub async fn list_project_directory(
    project_path: String,
    relative_dir: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<Vec<DirectoryEntry>> {
    let root = registered_root(&registry, &project_path)?;
    list_directory(&root, &relative_dir)
}

/// A file's contents for the read-only viewer; binary and very large files come back as a notice.
#[tauri::command]
pub async fn read_project_file(
    project_path: String,
    relative_path: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<FileContent> {
    let root = registered_root(&registry, &project_path)?;
    read_file(&root, &relative_path)
}

/// Saves an edited text file (explicit user action only). Pass the `version` the file was read with to
/// refuse with `conflict` if it changed on disk since; omit it only when the user chose to overwrite.
/// Returns the new version.
#[tauri::command]
pub async fn write_project_file(
    project_path: String,
    relative_path: String,
    text: String,
    expected_version: Option<String>,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<String> {
    let root = registered_root(&registry, &project_path)?;
    write_text_file(&root, &relative_path, &text, expected_version.as_deref())
}

/// The files that differ from the last commit (the agent's uncommitted work), with line counts.
#[tauri::command]
pub async fn list_project_changes(
    project_path: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<ProjectChanges> {
    let root = registered_root(&registry, &project_path)?;
    changed_files(&root)
}

/// The last-commit version of a file (the "before" side of its diff).
#[tauri::command]
pub async fn read_base_file(
    project_path: String,
    relative_path: String,
    registry: State<'_, ProjectRegistry>,
) -> AppResult<BaseFile> {
    let root = registered_root(&registry, &project_path)?;
    base_file(&root, &relative_path)
}

/// The canonical root of a registered project; any other path is refused.
pub fn registered_root(registry: &ProjectRegistry, project_path: &str) -> AppResult<PathBuf> {
    let root = Path::new(project_path)
        .canonicalize()
        .map_err(|_| AppError::NotFound(project_path.to_owned()))?;
    if !registry.is_root(&root)? {
        return Err(AppError::OutsideWorkspace(project_path.to_owned()));
    }
    Ok(root)
}
