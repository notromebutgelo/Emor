use argon2::{Algorithm, Argon2, Params, Version};
use chacha20poly1305::{aead::Aead, KeyInit, XChaCha20Poly1305, XNonce};
use rand::RngExt;
use serde::{Deserialize, Serialize};
use thiserror::Error;
use zeroize::{Zeroize, Zeroizing};

pub(crate) const SECURITY_FORMAT_VERSION: u32 = 1;
const DEK_LENGTH: usize = 32;
const SALT_LENGTH: usize = 16;
const NONCE_LENGTH: usize = 24;
const ENVELOPE_CONTEXT: &[u8] = b"emor/dek-envelope/v1";

#[derive(Debug, Error, PartialEq, Eq)]
pub(crate) enum SecurityError {
    #[error("unable to unlock Emor")]
    UnableToUnlock,
    #[error("unsupported security metadata")]
    UnsupportedFormat,
    #[error("invalid security configuration")]
    InvalidConfiguration,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub(crate) struct KdfParameters {
    pub algorithm: String,
    pub memory_kib: u32,
    pub iterations: u32,
    pub parallelism: u32,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub(crate) struct DekEnvelope {
    pub salt: [u8; SALT_LENGTH],
    pub nonce: [u8; NONCE_LENGTH],
    pub ciphertext: Vec<u8>,
}

#[derive(Clone, Debug, Serialize, Deserialize)]
pub(crate) struct SecurityMetadata {
    pub format_version: u32,
    pub kdf: KdfParameters,
    pub master_envelope: DekEnvelope,
    pub recovery_envelope: DekEnvelope,
}

pub(crate) struct SetupMaterial {
    pub dek: [u8; DEK_LENGTH],
    pub metadata: SecurityMetadata,
}

pub(crate) fn rotate_recovery_material(
    dek: &[u8; DEK_LENGTH],
    master_password: &str,
    recovery_key: [u8; DEK_LENGTH],
) -> Result<SecurityMetadata, SecurityError> {
    let kdf = calibrated_kdf_parameters();
    let master_salt = random_bytes();
    let recovery_salt = random_bytes();
    let master_kek = derive_key(master_password.as_bytes(), &master_salt, &kdf)?;
    let recovery_kek = derive_key(&recovery_key, &recovery_salt, &kdf)?;

    let master_envelope = wrap_dek(dek, &master_kek, master_salt)?;
    let recovery_envelope = wrap_dek(dek, &recovery_kek, recovery_salt)?;

    Ok(SecurityMetadata {
        format_version: SECURITY_FORMAT_VERSION,
        kdf,
        master_envelope,
        recovery_envelope,
    })
}

pub(crate) fn create_setup_material(
    master_password: &str,
    recovery_key: [u8; DEK_LENGTH],
) -> Result<SetupMaterial, SecurityError> {
    let mut dek = random_bytes();
    let metadata = rotate_recovery_material(&dek, master_password, recovery_key)?;

    Ok(SetupMaterial {
        dek: core::mem::take(&mut dek),
        metadata,
    })
}

impl SecurityMetadata {
    pub(crate) fn unwrap_with_master_password(
        &self,
        master_password: &str,
    ) -> Result<[u8; DEK_LENGTH], SecurityError> {
        self.ensure_supported()?;
        let key = derive_key(
            master_password.as_bytes(),
            &self.master_envelope.salt,
            &self.kdf,
        )?;
        unwrap_dek(&self.master_envelope, &key)
    }

    pub(crate) fn unwrap_with_recovery_key(
        &self,
        recovery_key: &[u8; DEK_LENGTH],
    ) -> Result<[u8; DEK_LENGTH], SecurityError> {
        self.ensure_supported()?;
        let key = derive_key(recovery_key, &self.recovery_envelope.salt, &self.kdf)?;
        unwrap_dek(&self.recovery_envelope, &key)
    }

    fn ensure_supported(&self) -> Result<(), SecurityError> {
        if self.format_version != SECURITY_FORMAT_VERSION || self.kdf.algorithm != "argon2id" {
            return Err(SecurityError::UnsupportedFormat);
        }
        Ok(())
    }
}

fn calibrated_kdf_parameters() -> KdfParameters {
    // This conservative proof-of-concept setting is intentionally re-calibrated
    // and persisted before production setup is enabled.
    KdfParameters {
        algorithm: "argon2id".to_owned(),
        memory_kib: 19_456,
        iterations: 2,
        parallelism: 1,
    }
}

fn derive_key(
    secret: &[u8],
    salt: &[u8; SALT_LENGTH],
    parameters: &KdfParameters,
) -> Result<Zeroizing<[u8; DEK_LENGTH]>, SecurityError> {
    let argon_parameters = Params::new(
        parameters.memory_kib,
        parameters.iterations,
        parameters.parallelism,
        Some(DEK_LENGTH),
    )
    .map_err(|_| SecurityError::InvalidConfiguration)?;
    let argon = Argon2::new(Algorithm::Argon2id, Version::V0x13, argon_parameters);
    let mut output = Zeroizing::new([0_u8; DEK_LENGTH]);
    argon
        .hash_password_into(secret, salt, output.as_mut())
        .map_err(|_| SecurityError::UnableToUnlock)?;
    Ok(output)
}

fn wrap_dek(
    dek: &[u8; DEK_LENGTH],
    kek: &[u8; DEK_LENGTH],
    salt: [u8; SALT_LENGTH],
) -> Result<DekEnvelope, SecurityError> {
    let nonce_bytes = random_bytes();
    let cipher =
        XChaCha20Poly1305::new_from_slice(kek).map_err(|_| SecurityError::InvalidConfiguration)?;
    let nonce = XNonce::try_from(nonce_bytes.as_slice())
        .map_err(|_| SecurityError::InvalidConfiguration)?;
    let ciphertext = cipher
        .encrypt(
            &nonce,
            chacha20poly1305::aead::Payload {
                msg: dek,
                aad: ENVELOPE_CONTEXT,
            },
        )
        .map_err(|_| SecurityError::UnableToUnlock)?;
    Ok(DekEnvelope {
        salt,
        nonce: nonce_bytes,
        ciphertext,
    })
}

fn unwrap_dek(
    envelope: &DekEnvelope,
    kek: &Zeroizing<[u8; DEK_LENGTH]>,
) -> Result<[u8; DEK_LENGTH], SecurityError> {
    let cipher = XChaCha20Poly1305::new_from_slice(kek.as_ref())
        .map_err(|_| SecurityError::InvalidConfiguration)?;
    let mut plaintext = cipher
        .decrypt(
            &XNonce::try_from(envelope.nonce.as_slice())
                .map_err(|_| SecurityError::InvalidConfiguration)?,
            chacha20poly1305::aead::Payload {
                msg: &envelope.ciphertext,
                aad: ENVELOPE_CONTEXT,
            },
        )
        .map_err(|_| SecurityError::UnableToUnlock)?;
    let dek: [u8; DEK_LENGTH] = plaintext
        .as_slice()
        .try_into()
        .map_err(|_| SecurityError::UnableToUnlock)?;
    plaintext.zeroize();
    Ok(dek)
}

fn random_bytes<const N: usize>() -> [u8; N] {
    let mut value = [0_u8; N];
    rand::rng().fill(&mut value);
    value
}
