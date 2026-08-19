mod commands;
mod database;
mod repositories;
mod security;

use tauri::Manager;

use security::session::SessionService;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let data_directory = app.path().app_local_data_dir()?;
            app.manage(SessionService::new(data_directory));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::session::session_status,
            commands::session::setup_master_password,
            commands::session::unlock_with_master_password,
            commands::session::unlock_with_recovery_key,
            commands::session::rotate_master_password_after_recovery,
            commands::session::lock_session,
            commands::folders::list_folders,
            commands::folders::list_archived_folders,
            commands::folders::create_folder,
            commands::folders::update_folder,
            commands::folders::archive_folder,
            commands::folders::restore_archived_folder,
            commands::notes::create_note,
            commands::notes::list_notes,
            commands::notes::update_note,
            commands::notes::archive_note,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
