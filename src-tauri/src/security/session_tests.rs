use super::session::{SessionError, SessionService, MINIMUM_MASTER_PASSWORD_LENGTH};

#[test]
fn setup_persists_an_encrypted_database_and_unlocks_after_reopen() {
    // Arrange
    let directory = tempfile::tempdir().unwrap();
    let password = "a master password with enough length";
    let service = SessionService::new(directory.path().to_path_buf());

    // Act
    let recovery_key = service.setup(password, password).unwrap();
    service.lock().unwrap();
    let reopened = SessionService::new(directory.path().to_path_buf());

    // Assert
    assert!(reopened.is_initialized());
    assert!(!reopened.is_unlocked());
    reopened.unlock_with_master_password(password).unwrap();
    reopened.lock().unwrap();
    reopened.unlock_with_recovery_key(&recovery_key).unwrap();
}

#[test]
fn setup_rejects_short_or_mismatched_master_passwords_without_creating_data() {
    // Arrange
    let directory = tempfile::tempdir().unwrap();
    let service = SessionService::new(directory.path().to_path_buf());
    let valid_password = "a master password with enough length";

    // Act and assert
    assert_eq!(
        service.setup("too short", "too short"),
        Err(SessionError::MasterPasswordTooShort)
    );
    assert_eq!(
        service.setup(valid_password, "a different confirmation"),
        Err(SessionError::MasterPasswordConfirmationMismatch)
    );
    assert!(!service.is_initialized());
    assert_eq!(MINIMUM_MASTER_PASSWORD_LENGTH, 14);
}

#[test]
fn recovery_key_parser_rejects_malformed_values() {
    // Arrange
    let directory = tempfile::tempdir().unwrap();
    let service = SessionService::new(directory.path().to_path_buf());
    let password = "a master password with enough length";
    service.setup(password, password).unwrap();
    service.lock().unwrap();

    // Act and assert
    assert_eq!(
        service.unlock_with_recovery_key("not-a-recovery-key"),
        Err(SessionError::UnableToUnlock)
    );
}

#[test]
fn recovery_unlock_requires_master_password_rotation_before_normal_access() {
    let directory = tempfile::tempdir().unwrap();
    let original_password = "a master password with enough length";
    let replacement_password = "an even safer replacement password";
    let service = SessionService::new(directory.path().to_path_buf());

    let recovery_key = service.setup(original_password, original_password).unwrap();
    service.lock().unwrap();
    service.unlock_with_recovery_key(&recovery_key).unwrap();

    assert!(service.is_unlocked());
    assert!(service.is_recovery_pending());

    let rotated_recovery_key = service
        .rotate_master_password_after_recovery(replacement_password, replacement_password)
        .unwrap();

    assert!(!rotated_recovery_key.is_empty());
    assert!(!service.is_recovery_pending());

    service.lock().unwrap();
    assert_eq!(
        service.unlock_with_master_password(original_password),
        Err(SessionError::UnableToUnlock)
    );
    service
        .unlock_with_master_password(replacement_password)
        .unwrap();
}
