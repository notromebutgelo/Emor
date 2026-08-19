use crate::repositories::folders::INBOX_ID;
use rusqlite::{params, Connection, Row};
use serde::Serialize;
use uuid::Uuid;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct Note {
    pub id: String,
    pub title: String,
    pub content_json: String,
    pub content_text: String,
    pub created_at: String,
    pub updated_at: String,
    pub folder_id: String,
    pub folder_name: String,
    pub folder_color: String,
    pub version: i64,
}

const EMPTY_DOCUMENT_JSON: &str = r#"{"type":"doc","content":[{"type":"paragraph"}]}"#;
const NOTE_SELECT: &str = "
    SELECT
      n.id,
      n.title,
      n.content_json,
      n.content_text,
      n.created_at,
      n.updated_at,
      n.folder_id,
      f.name,
      f.color,
      n.version
    FROM notes n
    LEFT JOIN folders f ON f.id = n.folder_id
";

pub(crate) fn create(connection: &Connection, folder_id: Option<&str>) -> rusqlite::Result<Note> {
    let id = Uuid::now_v7().to_string();
    let folder_id = folder_id.unwrap_or(INBOX_ID);
    connection.execute(
        "INSERT INTO notes
         (id, folder_id, title, content_json, content_text, created_at, updated_at, archived_at, version)
         VALUES (
           ?1, ?2, 'Untitled note', ?3, '',
           strftime('%Y-%m-%dT%H:%M:%fZ','now'),
           strftime('%Y-%m-%dT%H:%M:%fZ','now'),
           NULL, 1
         )",
        params![id, folder_id, EMPTY_DOCUMENT_JSON],
    )?;
    get_by_id(connection, &id)
}

pub(crate) fn list(
    connection: &Connection,
    folder_id: Option<&str>,
) -> rusqlite::Result<Vec<Note>> {
    let sql = match folder_id {
        Some(_) => format!(
            "{NOTE_SELECT}
             WHERE n.archived_at IS NULL AND n.folder_id = ?1
             ORDER BY n.updated_at DESC"
        ),
        None => format!(
            "{NOTE_SELECT}
             WHERE n.archived_at IS NULL
             ORDER BY n.updated_at DESC"
        ),
    };
    let mut statement = connection.prepare(&sql)?;
    let notes = match folder_id {
        Some(folder_id) => statement.query_map(params![folder_id], map_note)?.collect(),
        None => statement.query_map([], map_note)?.collect(),
    };
    notes
}

pub(crate) fn update(
    connection: &Connection,
    id: &str,
    title: &str,
    content_json: &str,
    content_text: &str,
    folder_id: Option<&str>,
    expected_version: i64,
) -> rusqlite::Result<Note> {
    let folder_id = folder_id.unwrap_or(INBOX_ID);
    if connection.execute(
        "UPDATE notes
         SET folder_id = ?2,
             title = ?3,
             content_json = ?4,
             content_text = ?5,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'),
             version = version + 1
         WHERE id = ?1 AND version = ?6 AND archived_at IS NULL",
        params![
            id,
            folder_id,
            title,
            content_json,
            content_text,
            expected_version
        ],
    )? != 1
    {
        return Err(rusqlite::Error::QueryReturnedNoRows);
    }
    get_by_id(connection, id)
}

pub(crate) fn archive(connection: &Connection, id: &str) -> rusqlite::Result<()> {
    if connection.execute(
        "UPDATE notes
         SET archived_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'),
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'),
             version = version + 1
         WHERE id = ?1 AND archived_at IS NULL",
        params![id],
    )? != 1
    {
        return Err(rusqlite::Error::QueryReturnedNoRows);
    }
    Ok(())
}

fn get_by_id(connection: &Connection, id: &str) -> rusqlite::Result<Note> {
    connection.query_row(
        &format!("{NOTE_SELECT} WHERE n.id = ?1"),
        params![id],
        map_note,
    )
}

fn map_note(row: &Row<'_>) -> rusqlite::Result<Note> {
    let folder_id = row.get::<_, Option<String>>(6)?;
    let folder_name = row.get::<_, Option<String>>(7)?;
    let folder_color = row.get::<_, Option<String>>(8)?;
    Ok(Note {
        id: row.get(0)?,
        title: row.get(1)?,
        content_json: row.get(2)?,
        content_text: row.get(3)?,
        created_at: row.get(4)?,
        updated_at: row.get(5)?,
        folder_id: folder_id.unwrap_or_else(|| INBOX_ID.to_owned()),
        folder_name: folder_name.unwrap_or_else(|| "Inbox".to_owned()),
        folder_color: folder_color.unwrap_or_else(|| "blue".to_owned()),
        version: row.get(9)?,
    })
}
