use serde::Serialize;
use tauri::State;

use crate::security::session::{SessionError, SessionService};

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct SessionStatus {
    initialized: bool,
    unlocked: bool,
    recovery_required: bool,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub(crate) struct SetupResult {
    recovery_key: String,
    session: SessionStatus,
}

#[tauri::command]
pub(crate) fn session_status(session: State<'_, SessionService>) -> SessionStatus {
    status(&session)
}

#[tauri::command]
pub(crate) fn setup_master_password(
    password: String,
    confirmation: String,
    session: State<'_, SessionService>,
) -> Result<SetupResult, String> {
    let recovery_key = session
        .setup(&password, &confirmation)
        .map_err(expose_setup_error)?;
    Ok(SetupResult {
        recovery_key,
        session: status(&session),
    })
}

#[tauri::command]
pub(crate) fn unlock_with_master_password(
    password: String,
    session: State<'_, SessionService>,
) -> Result<SessionStatus, String> {
    session
        .unlock_with_master_password(&password)
        .map_err(|_| "Unable to unlock Emor".to_owned())?;
    Ok(status(&session))
}

#[tauri::command]
pub(crate) fn unlock_with_recovery_key(
    recovery_key: String,
    session: State<'_, SessionService>,
) -> Result<SessionStatus, String> {
    session
        .unlock_with_recovery_key(&recovery_key)
        .map_err(|_| "Unable to unlock Emor with that recovery key".to_owned())?;
    Ok(status(&session))
}

#[tauri::command]
pub(crate) fn rotate_master_password_after_recovery(
    password: String,
    confirmation: String,
    session: State<'_, SessionService>,
) -> Result<SetupResult, String> {
    let recovery_key = session
        .rotate_master_password_after_recovery(&password, &confirmation)
        .map_err(expose_recovery_reset_error)?;
    Ok(SetupResult {
        recovery_key,
        session: status(&session),
    })
}

#[tauri::command]
pub(crate) fn lock_session(session: State<'_, SessionService>) -> Result<SessionStatus, String> {
    session
        .lock()
        .map_err(|_| "Unable to lock Emor".to_owned())?;
    Ok(status(&session))
}

fn status(session: &SessionService) -> SessionStatus {
    SessionStatus {
        initialized: session.is_initialized(),
        unlocked: session.is_unlocked(),
        recovery_required: session.is_recovery_pending(),
    }
}

fn expose_setup_error(error: SessionError) -> String {
    match error {
        SessionError::MasterPasswordTooShort | SessionError::MasterPasswordConfirmationMismatch => {
            error.to_string()
        }
        _ => "Unable to set up Emor".to_owned(),
    }
}

fn expose_recovery_reset_error(error: SessionError) -> String {
    match error {
        SessionError::MasterPasswordTooShort
        | SessionError::MasterPasswordConfirmationMismatch
        | SessionError::RecoveryResetNotActive => error.to_string(),
        _ => "Unable to secure Emor with a new master password".to_owned(),
    }
}
