use std::path::Path;

use rusqlite::Connection;
use rusqlite_migration::{Migrations, M};
use thiserror::Error;

fn migrations() -> Migrations<'static> {
    Migrations::new(vec![
        M::up(
            "
        CREATE TABLE folders (
          id TEXT PRIMARY KEY,
          name TEXT NOT NULL COLLATE NOCASE,
          color TEXT NOT NULL,
          sort_order INTEGER NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          archived_at TEXT NULL,
          version INTEGER NOT NULL
        );
        CREATE TABLE notes (
          id TEXT PRIMARY KEY,
          folder_id TEXT NULL REFERENCES folders(id) ON DELETE SET NULL,
          title TEXT NOT NULL,
          content_json TEXT NOT NULL,
          content_text TEXT NOT NULL,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL,
          archived_at TEXT NULL,
          version INTEGER NOT NULL
        );
        CREATE INDEX notes_active_folder_updated_idx
          ON notes(folder_id, updated_at DESC) WHERE archived_at IS NULL;
        CREATE INDEX folders_active_sort_idx
          ON folders(sort_order) WHERE archived_at IS NULL;
        CREATE UNIQUE INDEX folders_active_name_idx
          ON folders(name) WHERE archived_at IS NULL;
        ",
        )
        .foreign_key_check(),
        M::up(
            "
        CREATE INDEX IF NOT EXISTS notes_active_updated_idx
          ON notes(updated_at DESC) WHERE archived_at IS NULL;
        ",
        )
        .foreign_key_check(),
    ])
}

#[derive(Debug, Error)]
pub(crate) enum DatabaseError {
    #[error("unable to open encrypted data")]
    Open,
    #[error("unable to apply data migration")]
    Migration,
}

pub(crate) fn open_encrypted(path: &Path, dek: &[u8; 32]) -> Result<Connection, DatabaseError> {
    let mut connection = Connection::open(path).map_err(|_| DatabaseError::Open)?;
    let key = hex::encode(dek);
    connection
        .execute_batch(&format!("PRAGMA key = \"x'{key}'\";"))
        .map_err(|_| DatabaseError::Open)?;
    connection
        .query_row("SELECT count(*) FROM sqlite_master", [], |row| {
            row.get::<_, i64>(0)
        })
        .map_err(|_| DatabaseError::Open)?;
    connection
        .pragma_update(None, "foreign_keys", "OFF")
        .map_err(|_| DatabaseError::Open)?;
    migrations()
        .to_latest(&mut connection)
        .map_err(|_| DatabaseError::Migration)?;
    connection
        .pragma_update(None, "foreign_keys", "ON")
        .map_err(|_| DatabaseError::Open)?;
    Ok(connection)
}

#[cfg(test)]
mod tests;
