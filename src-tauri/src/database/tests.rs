use super::open_encrypted;

#[test]
fn encrypted_database_rejects_a_different_dek() {
    let directory = tempfile::tempdir().unwrap();
    let database_path = directory.path().join("emor.db");

    let connection = open_encrypted(&database_path, &[1_u8; 32]).unwrap();
    connection
        .execute(
            "INSERT INTO folders VALUES ('inbox', 'Inbox', 'blue', 0, 'now', 'now', NULL, 1)",
            [],
        )
        .unwrap();
    drop(connection);

    assert!(open_encrypted(&database_path, &[2_u8; 32]).is_err());
}
