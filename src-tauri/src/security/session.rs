use std::{
    fs,
    path::{Path, PathBuf},
    sync::Mutex,
    thread,
};

use rand::RngExt;
use rusqlite::Connection;
use thiserror::Error;
use zeroize::Zeroizing;

use crate::database::open_encrypted;
use crate::repositories::folders::ensure_inbox;

use super::envelope::{create_setup_material, rotate_recovery_material, SecurityMetadata};

pub(crate) const MINIMUM_MASTER_PASSWORD_LENGTH: usize = 14;
const RECOVERY_KEY_LENGTH: usize = 32;

#[derive(Debug, Error, PartialEq, Eq)]
pub(crate) enum SessionError {
    #[error("a master password must be at least 14 characters")]
    MasterPasswordTooShort,
    #[error("master password confirmation does not match")]
    MasterPasswordConfirmationMismatch,
    #[error("Emor is already set up")]
    AlreadyInitialized,
    #[error("Emor has not been set up")]
    NotInitialized,
    #[error("Emor is already unlocked")]
    AlreadyUnlocked,
    #[error("unable to unlock Emor")]
    UnableToUnlock,
    #[error("unable to store encrypted data")]
    Storage,
    #[error("recovery mode is not active")]
    RecoveryResetNotActive,
}

pub(crate) struct SessionService {
    root: PathBuf,
    connection: Mutex<Option<Connection>>,
    active_dek: Mutex<Option<Zeroizing<[u8; RECOVERY_KEY_LENGTH]>>>,
    recovery_mode: Mutex<bool>,
}

impl SessionService {
    pub(crate) fn new(root: PathBuf) -> Self {
        Self {
            root,
            connection: Mutex::new(None),
            active_dek: Mutex::new(None),
            recovery_mode: Mutex::new(false),
        }
    }

    pub(crate) fn is_initialized(&self) -> bool {
        self.metadata_path().is_file()
    }

    pub(crate) fn is_unlocked(&self) -> bool {
        self.connection
            .lock()
            .is_ok_and(|session| session.is_some())
    }

    pub(crate) fn is_recovery_pending(&self) -> bool {
        self.recovery_mode
            .lock()
            .is_ok_and(|recovery_mode| *recovery_mode)
    }

    pub(crate) fn setup(
        &self,
        master_password: &str,
        confirmation: &str,
    ) -> Result<String, SessionError> {
        validate_master_password(master_password, confirmation)?;
        if self.is_initialized() {
            return Err(SessionError::AlreadyInitialized);
        }

        fs::create_dir_all(self.security_directory()).map_err(|_| SessionError::Storage)?;
        fs::create_dir_all(self.data_directory()).map_err(|_| SessionError::Storage)?;

        let recovery_key = random_recovery_key();
        let material = run_on_crypto_stack(|| {
            create_setup_material(master_password, recovery_key)
                .map_err(|_| SessionError::UnableToUnlock)
        })?;

        write_metadata(&self.metadata_path(), &material.metadata)?;
        self.open_and_store(material.dek, false)?;

        Ok(format_recovery_key(&recovery_key))
    }

    pub(crate) fn unlock_with_master_password(
        &self,
        master_password: &str,
    ) -> Result<(), SessionError> {
        let metadata = self.load_metadata()?;
        let dek = run_on_crypto_stack(|| {
            metadata
                .unwrap_with_master_password(master_password)
                .map_err(|_| SessionError::UnableToUnlock)
        })?;
        self.open_and_store(dek, false)
    }

    pub(crate) fn unlock_with_recovery_key(&self, recovery_key: &str) -> Result<(), SessionError> {
        let recovery_key = parse_recovery_key(recovery_key)?;
        let metadata = self.load_metadata()?;
        let dek = run_on_crypto_stack(|| {
            metadata
                .unwrap_with_recovery_key(&recovery_key)
                .map_err(|_| SessionError::UnableToUnlock)
        })?;
        self.open_and_store(dek, true)
    }

    pub(crate) fn rotate_master_password_after_recovery(
        &self,
        master_password: &str,
        confirmation: &str,
    ) -> Result<String, SessionError> {
        validate_master_password(master_password, confirmation)?;
        if !self.is_recovery_pending() {
            return Err(SessionError::RecoveryResetNotActive);
        }

        let dek = {
            let active_dek = self.active_dek.lock().map_err(|_| SessionError::Storage)?;
            let dek = active_dek
                .as_ref()
                .ok_or(SessionError::RecoveryResetNotActive)?;
            **dek
        };

        let recovery_key = random_recovery_key();
        let metadata = run_on_crypto_stack(|| {
            rotate_recovery_material(&dek, master_password, recovery_key)
                .map_err(|_| SessionError::UnableToUnlock)
        })?;
        write_metadata(&self.metadata_path(), &metadata)?;

        let mut recovery_mode = self
            .recovery_mode
            .lock()
            .map_err(|_| SessionError::Storage)?;
        *recovery_mode = false;

        Ok(format_recovery_key(&recovery_key))
    }

    pub(crate) fn lock(&self) -> Result<(), SessionError> {
        let mut session = self.connection.lock().map_err(|_| SessionError::Storage)?;
        drop(session.take());
        let mut active_dek = self.active_dek.lock().map_err(|_| SessionError::Storage)?;
        drop(active_dek.take());
        let mut recovery_mode = self
            .recovery_mode
            .lock()
            .map_err(|_| SessionError::Storage)?;
        *recovery_mode = false;
        Ok(())
    }

    pub(crate) fn with_connection<T, E>(
        &self,
        operation: impl FnOnce(&Connection) -> Result<T, E>,
    ) -> Result<T, E>
    where
        E: From<SessionError>,
    {
        let session = self
            .connection
            .lock()
            .map_err(|_| SessionError::Storage.into())?;
        let connection = session
            .as_ref()
            .ok_or_else(|| SessionError::UnableToUnlock.into())?;
        operation(connection)
    }

    fn load_metadata(&self) -> Result<SecurityMetadata, SessionError> {
        let bytes = fs::read(self.metadata_path()).map_err(|_| SessionError::NotInitialized)?;
        serde_json::from_slice(&bytes).map_err(|_| SessionError::UnableToUnlock)
    }

    fn open_and_store(
        &self,
        dek: [u8; RECOVERY_KEY_LENGTH],
        recovery_mode: bool,
    ) -> Result<(), SessionError> {
        let connection = open_encrypted(&self.database_path(), &dek)
            .map_err(|_| SessionError::UnableToUnlock)?;
        ensure_inbox(&connection).map_err(|_| SessionError::UnableToUnlock)?;
        let mut session = self.connection.lock().map_err(|_| SessionError::Storage)?;
        if session.is_some() {
            return Err(SessionError::AlreadyUnlocked);
        }
        let mut active_dek = self.active_dek.lock().map_err(|_| SessionError::Storage)?;
        let mut recovery_state = self
            .recovery_mode
            .lock()
            .map_err(|_| SessionError::Storage)?;
        *session = Some(connection);
        *active_dek = Some(Zeroizing::new(dek));
        *recovery_state = recovery_mode;
        Ok(())
    }

    fn data_directory(&self) -> PathBuf {
        self.root.join("data")
    }

    fn database_path(&self) -> PathBuf {
        self.data_directory().join("emor.db")
    }

    fn security_directory(&self) -> PathBuf {
        self.root.join("security")
    }

    fn metadata_path(&self) -> PathBuf {
        self.security_directory().join("metadata.json")
    }
}

fn validate_master_password(password: &str, confirmation: &str) -> Result<(), SessionError> {
    if password.chars().count() < MINIMUM_MASTER_PASSWORD_LENGTH {
        return Err(SessionError::MasterPasswordTooShort);
    }
    if password != confirmation {
        return Err(SessionError::MasterPasswordConfirmationMismatch);
    }
    Ok(())
}

fn random_recovery_key() -> [u8; RECOVERY_KEY_LENGTH] {
    let mut key = [0_u8; RECOVERY_KEY_LENGTH];
    rand::rng().fill(&mut key);
    key
}

fn format_recovery_key(recovery_key: &[u8; RECOVERY_KEY_LENGTH]) -> String {
    let encoded = hex::encode_upper(recovery_key);
    encoded
        .as_bytes()
        .chunks(8)
        .map(std::str::from_utf8)
        .collect::<Result<Vec<_>, _>>()
        .expect("hex output is always valid UTF-8")
        .join("-")
}

fn parse_recovery_key(value: &str) -> Result<[u8; RECOVERY_KEY_LENGTH], SessionError> {
    if !value.chars().all(|character| {
        character.is_ascii_hexdigit() || character == '-' || character.is_whitespace()
    }) {
        return Err(SessionError::UnableToUnlock);
    }
    let compact: String = value
        .chars()
        .filter(|character| character.is_ascii_hexdigit())
        .collect();
    let decoded = hex::decode(compact).map_err(|_| SessionError::UnableToUnlock)?;
    decoded.try_into().map_err(|_| SessionError::UnableToUnlock)
}

fn write_metadata(path: &Path, metadata: &SecurityMetadata) -> Result<(), SessionError> {
    let serialized = serde_json::to_vec_pretty(metadata).map_err(|_| SessionError::Storage)?;
    fs::write(path, serialized).map_err(|_| SessionError::Storage)
}

fn run_on_crypto_stack<T: Send>(
    operation: impl FnOnce() -> Result<T, SessionError> + Send,
) -> Result<T, SessionError> {
    thread::scope(|scope| {
        thread::Builder::new()
            .name("emor-crypto".to_owned())
            .stack_size(8 * 1024 * 1024)
            .spawn_scoped(scope, operation)
            .map_err(|_| SessionError::Storage)?
            .join()
            .map_err(|_| SessionError::Storage)?
    })
}
