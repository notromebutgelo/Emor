use super::envelope::{create_setup_material, SecurityError, SECURITY_FORMAT_VERSION};

#[test]
fn master_password_and_recovery_key_unlock_the_same_dek_independently() {
    let material = create_setup_material("a secure master password", [7_u8; 32]).unwrap();

    assert_eq!(
        material
            .metadata
            .unwrap_with_master_password("a secure master password")
            .unwrap(),
        material.dek
    );
    assert_eq!(
        material
            .metadata
            .unwrap_with_recovery_key(&[7_u8; 32])
            .unwrap(),
        material.dek
    );
}

#[test]
fn wrong_factor_and_tampered_ciphertext_are_rejected() {
    let mut material = create_setup_material("a secure master password", [7_u8; 32]).unwrap();

    assert_eq!(
        material
            .metadata
            .unwrap_with_master_password("wrong password"),
        Err(SecurityError::UnableToUnlock)
    );

    material.metadata.master_envelope.ciphertext[0] ^= 1;
    assert_eq!(
        material
            .metadata
            .unwrap_with_master_password("a secure master password"),
        Err(SecurityError::UnableToUnlock)
    );
}

#[test]
fn unknown_metadata_versions_are_rejected() {
    let mut material = create_setup_material("a secure master password", [7_u8; 32]).unwrap();
    material.metadata.format_version = SECURITY_FORMAT_VERSION + 1;

    assert_eq!(
        material
            .metadata
            .unwrap_with_master_password("a secure master password"),
        Err(SecurityError::UnsupportedFormat)
    );
}
