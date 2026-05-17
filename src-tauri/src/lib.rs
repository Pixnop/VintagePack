mod api;
mod error;
mod install;
mod modinfo;
mod paths;
mod profile;
mod state;

use state::AppState;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_shell::init())
        .manage(AppState::default())
        .invoke_handler(tauri::generate_handler![
            api::search_mods,
            api::get_mod_details,
            modinfo::extract_modinfo,
            modinfo::extract_modinfo_cached,
            paths::detect_mods_folder,
            paths::pick_mods_folder,
            paths::open_folder,
            install::list_installed_mods,
            install::install_modpack,
            install::cancel_install,
            install::delete_mod_file,
            profile::list_profiles,
            profile::save_profile,
            profile::load_profile,
            profile::delete_profile,
            profile::get_app_dir,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
