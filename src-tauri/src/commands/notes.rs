use crate::{
    repositories::notes::{archive, create, list, update, Note},
    security::session::SessionService,
};
use tauri::State;

#[tauri::command]
pub(crate) fn create_note(
    folder_id: Option<String>,
    session: State<'_, SessionService>,
) -> Result<Note, String> {
    session
        .with_connection(|connection| {
            create(connection, folder_id.as_deref())
                .map_err(|_| crate::security::session::SessionError::Storage)
        })
        .map_err(|_| "Unable to save note".to_owned())
}

#[tauri::command]
pub(crate) fn list_notes(
    folder_id: Option<String>,
    session: State<'_, SessionService>,
) -> Result<Vec<Note>, String> {
    session
        .with_connection(|connection| {
            list(connection, folder_id.as_deref())
                .map_err(|_| crate::security::session::SessionError::Storage)
        })
        .map_err(|_| "Unable to load notes".to_owned())
}

#[tauri::command]
pub(crate) fn update_note(
    id: String,
    title: String,
    content_json: String,
    content_text: String,
    folder_id: Option<String>,
    expected_version: i64,
    session: State<'_, SessionService>,
) -> Result<Note, String> {
    session
        .with_connection(|connection| {
            update(
                connection,
                &id,
                &title,
                &content_json,
                &content_text,
                folder_id.as_deref(),
                expected_version,
            )
            .map_err(|_| crate::security::session::SessionError::Storage)
        })
        .map_err(|_| "Unable to save note".to_owned())
}

#[tauri::command]
pub(crate) fn archive_note(id: String, session: State<'_, SessionService>) -> Result<(), String> {
    session
        .with_connection(|connection| {
            archive(connection, &id).map_err(|_| crate::security::session::SessionError::Storage)
        })
        .map_err(|_| "Unable to delete note".to_owned())
}
