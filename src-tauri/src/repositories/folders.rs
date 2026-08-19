use rusqlite::{params, Connection};
use serde::Serialize;
use thiserror::Error;
use uuid::Uuid;

pub(crate) const INBOX_ID: &str = "00000000-0000-7000-8000-000000000001";

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Folder {
    pub id: String,
    pub name: String,
    pub color: String,
    pub note_count: i64,
    pub archived_at: Option<String>,
    pub version: i64,
}

#[derive(Debug, Error)]
pub(crate) enum FolderRepositoryError {
    #[error("unable to prepare folders")]
    Storage,
    #[error("that folder does not exist")]
    NotFound,
    #[error("Inbox cannot be changed")]
    Reserved,
    #[error("a folder with that name already exists")]
    DuplicateName,
}

pub(crate) fn list(connection: &Connection) -> rusqlite::Result<Vec<Folder>> {
    let mut statement = connection.prepare(
        "SELECT f.id, f.name, f.color, COUNT(n.id), f.version
         FROM folders f
         LEFT JOIN notes n ON n.folder_id = f.id AND n.archived_at IS NULL
         WHERE f.archived_at IS NULL
         GROUP BY f.id
         ORDER BY f.sort_order, f.created_at",
    )?;
    let rows = statement
        .query_map([], |row| {
            Ok(Folder {
                id: row.get(0)?,
                name: row.get(1)?,
                color: row.get(2)?,
                note_count: row.get(3)?,
                archived_at: None,
                version: row.get(4)?,
            })
        })?
        .collect();
    rows
}

pub(crate) fn list_archived(connection: &Connection) -> rusqlite::Result<Vec<Folder>> {
    let mut statement = connection.prepare(
        "SELECT f.id, f.name, f.color, COUNT(n.id), f.archived_at, f.version
         FROM folders f
         LEFT JOIN notes n ON n.folder_id = f.id AND n.archived_at IS NULL
         WHERE f.archived_at IS NOT NULL
         GROUP BY f.id
         ORDER BY f.archived_at DESC",
    )?;
    let rows = statement
        .query_map([], |row| {
            Ok(Folder {
                id: row.get(0)?,
                name: row.get(1)?,
                color: row.get(2)?,
                note_count: row.get(3)?,
                archived_at: row.get(4)?,
                version: row.get(5)?,
            })
        })?
        .collect();
    rows
}

pub(crate) fn create(
    connection: &Connection,
    name: &str,
    color: &str,
) -> Result<Folder, FolderRepositoryError> {
    let id = Uuid::now_v7().to_string();
    connection
        .execute(
            "INSERT INTO folders
         (id, name, color, sort_order, created_at, updated_at, archived_at, version)
         VALUES (
           ?1, ?2, ?3,
           (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM folders),
           strftime('%Y-%m-%dT%H:%M:%fZ','now'),
           strftime('%Y-%m-%dT%H:%M:%fZ','now'),
           NULL, 1
         )",
            params![id, name, color],
        )
        .map_err(map_write_error)?;
    Ok(Folder {
        id,
        name: name.to_owned(),
        color: color.to_owned(),
        note_count: 0,
        archived_at: None,
        version: 1,
    })
}

pub(crate) fn update(
    connection: &Connection,
    id: &str,
    name: &str,
    color: &str,
) -> Result<Folder, FolderRepositoryError> {
    ensure_mutable_folder(connection, id)?;
    if connection
        .execute(
            "UPDATE folders
             SET name = ?2,
                 color = ?3,
                 updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'),
                 version = version + 1
             WHERE id = ?1 AND archived_at IS NULL",
            params![id, name, color],
        )
        .map_err(map_write_error)?
        != 1
    {
        return Err(FolderRepositoryError::NotFound);
    }
    get_by_id(connection, id)
}

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct ArchiveFolderResult {
    pub moved_note_count: i64,
}

pub(crate) fn archive(
    connection: &Connection,
    id: &str,
) -> Result<ArchiveFolderResult, FolderRepositoryError> {
    ensure_mutable_folder(connection, id)?;
    let moved_note_count = connection
        .execute(
            "UPDATE notes
             SET folder_id = ?2,
                 updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'),
                 version = version + 1
             WHERE folder_id = ?1 AND archived_at IS NULL",
            params![id, INBOX_ID],
        )
        .map_err(|_| FolderRepositoryError::Storage)? as i64;
    if connection
        .execute(
            "UPDATE folders
             SET archived_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'),
                 updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'),
                 version = version + 1
             WHERE id = ?1 AND archived_at IS NULL",
            params![id],
        )
        .map_err(|_| FolderRepositoryError::Storage)?
        != 1
    {
        return Err(FolderRepositoryError::NotFound);
    }
    Ok(ArchiveFolderResult { moved_note_count })
}

pub(crate) fn restore(connection: &Connection, id: &str) -> Result<Folder, FolderRepositoryError> {
    if id == INBOX_ID {
        return Err(FolderRepositoryError::Reserved);
    }
    if connection
        .execute(
            "UPDATE folders
             SET archived_at = NULL,
                 sort_order = (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM folders WHERE archived_at IS NULL),
                 updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'),
                 version = version + 1
             WHERE id = ?1 AND archived_at IS NOT NULL",
            params![id],
        )
        .map_err(map_write_error)?
        != 1
    {
        return Err(FolderRepositoryError::NotFound);
    }
    get_by_id(connection, id)
}

pub(crate) fn ensure_inbox(connection: &Connection) -> Result<(), FolderRepositoryError> {
    connection
        .execute(
            "INSERT OR IGNORE INTO folders
             (id, name, color, sort_order, created_at, updated_at, archived_at, version)
             VALUES (?1, 'Inbox', 'blue', 0,
               strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
               strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), NULL, 1)",
            params![INBOX_ID],
        )
        .map_err(|_| FolderRepositoryError::Storage)?;
    connection
        .execute(
            "UPDATE notes SET folder_id = ?1
             WHERE folder_id IS NULL AND archived_at IS NULL",
            params![INBOX_ID],
        )
        .map_err(|_| FolderRepositoryError::Storage)?;
    Ok(())
}

fn ensure_mutable_folder(connection: &Connection, id: &str) -> Result<(), FolderRepositoryError> {
    if id == INBOX_ID {
        return Err(FolderRepositoryError::Reserved);
    }
    let exists: i64 = connection
        .query_row(
            "SELECT COUNT(*) FROM folders WHERE id = ?1 AND archived_at IS NULL",
            params![id],
            |row| row.get(0),
        )
        .map_err(|_| FolderRepositoryError::Storage)?;
    if exists == 0 {
        return Err(FolderRepositoryError::NotFound);
    }
    Ok(())
}

fn get_by_id(connection: &Connection, id: &str) -> Result<Folder, FolderRepositoryError> {
    connection
        .query_row(
            "SELECT f.id, f.name, f.color, COUNT(n.id), f.version
             FROM folders f
             LEFT JOIN notes n ON n.folder_id = f.id AND n.archived_at IS NULL
             WHERE f.id = ?1 AND f.archived_at IS NULL
             GROUP BY f.id",
            params![id],
            |row| {
                Ok(Folder {
                    id: row.get(0)?,
                    name: row.get(1)?,
                    color: row.get(2)?,
                    note_count: row.get(3)?,
                    archived_at: None,
                    version: row.get(4)?,
                })
            },
        )
        .map_err(|error| match error {
            rusqlite::Error::QueryReturnedNoRows => FolderRepositoryError::NotFound,
            _ => FolderRepositoryError::Storage,
        })
}

fn map_write_error(error: rusqlite::Error) -> FolderRepositoryError {
    match error {
        rusqlite::Error::SqliteFailure(ref failure, _)
            if failure.code == rusqlite::ErrorCode::ConstraintViolation =>
        {
            FolderRepositoryError::DuplicateName
        }
        _ => FolderRepositoryError::Storage,
    }
}
