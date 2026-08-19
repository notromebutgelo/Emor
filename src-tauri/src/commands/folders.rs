use crate::{
    repositories::folders::{
        archive, create, list, list_archived, restore, update, ArchiveFolderResult, Folder,
        FolderRepositoryError,
    },
    security::session::{SessionError, SessionService},
};
use tauri::State;
use thiserror::Error;

const ALLOWED_FOLDER_COLORS: &[&str] = &[
    "blue", "orange", "green", "purple", "rose", "gold", "charcoal",
];
const MAX_FOLDER_NAME_LENGTH: usize = 40;

#[tauri::command]
pub(crate) fn list_folders(session: State<'_, SessionService>) -> Result<Vec<Folder>, String> {
    session
        .with_connection(|connection| list(connection).map_err(|_| SessionError::Storage.into()))
        .map_err(expose_folder_command_error)
}

#[tauri::command]
pub(crate) fn list_archived_folders(
    session: State<'_, SessionService>,
) -> Result<Vec<Folder>, String> {
    session
        .with_connection(|connection| {
            list_archived(connection).map_err(|_| SessionError::Storage.into())
        })
        .map_err(expose_folder_command_error)
}

#[tauri::command]
pub(crate) fn create_folder(
    name: String,
    color: String,
    session: State<'_, SessionService>,
) -> Result<Folder, String> {
    let normalized_name = normalize_folder_name(&name)?;
    let normalized_color = normalize_folder_color(&color)?;
    session
        .with_connection(|connection| {
            create(connection, &normalized_name, &normalized_color)
                .map_err(FolderCommandError::from)
        })
        .map_err(expose_folder_command_error)
}

#[tauri::command]
pub(crate) fn update_folder(
    id: String,
    name: String,
    color: String,
    session: State<'_, SessionService>,
) -> Result<Folder, String> {
    let normalized_name = normalize_folder_name(&name)?;
    let normalized_color = normalize_folder_color(&color)?;
    session
        .with_connection(|connection| {
            update(connection, &id, &normalized_name, &normalized_color)
                .map_err(FolderCommandError::from)
        })
        .map_err(expose_folder_command_error)
}

#[tauri::command]
pub(crate) fn archive_folder(
    id: String,
    session: State<'_, SessionService>,
) -> Result<ArchiveFolderResult, String> {
    session
        .with_connection(|connection| archive(connection, &id).map_err(FolderCommandError::from))
        .map_err(expose_folder_command_error)
}

#[tauri::command]
pub(crate) fn restore_archived_folder(
    id: String,
    session: State<'_, SessionService>,
) -> Result<Folder, String> {
    session
        .with_connection(|connection| restore(connection, &id).map_err(FolderCommandError::from))
        .map_err(expose_folder_command_error)
}

#[derive(Debug, Error)]
enum FolderCommandError {
    #[error(transparent)]
    Session(#[from] SessionError),
    #[error(transparent)]
    Repository(#[from] FolderRepositoryError),
}

fn normalize_folder_name(value: &str) -> Result<String, String> {
    let trimmed = value.trim();
    if trimmed.is_empty() {
        return Err("Enter a folder name".to_owned());
    }
    if trimmed.chars().count() > MAX_FOLDER_NAME_LENGTH {
        return Err("Folder names must stay within 40 characters".to_owned());
    }
    Ok(trimmed.to_owned())
}

fn normalize_folder_color(value: &str) -> Result<String, String> {
    let normalized = value.trim().to_ascii_lowercase();
    if ALLOWED_FOLDER_COLORS.contains(&normalized.as_str()) {
        Ok(normalized)
    } else {
        Err("Choose one of Emor's folder colors".to_owned())
    }
}

fn expose_folder_error(error: FolderRepositoryError) -> String {
    match error {
        FolderRepositoryError::Storage => "Unable to update folder".to_owned(),
        FolderRepositoryError::NotFound => "That folder could not be found".to_owned(),
        FolderRepositoryError::Reserved => "Inbox cannot be edited or deleted".to_owned(),
        FolderRepositoryError::DuplicateName => "A folder with that name already exists".to_owned(),
    }
}

fn expose_folder_command_error(error: FolderCommandError) -> String {
    match error {
        FolderCommandError::Session(_) => "Unable to access folders right now".to_owned(),
        FolderCommandError::Repository(error) => expose_folder_error(error),
    }
}
