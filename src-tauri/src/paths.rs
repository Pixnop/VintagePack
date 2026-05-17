use crate::error::{AppError, AppResult};
use serde::Serialize;
use std::path::{Path, PathBuf};
use tauri::AppHandle;
use tauri_plugin_dialog::DialogExt;

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModsFolderInfo {
    pub path: String,
    pub exists: bool,
    pub auto_detected: bool,
}

/// Auto-detect the default Vintage Story mods folder for the current OS.
pub fn default_mods_folder() -> Option<PathBuf> {
    if cfg!(target_os = "windows") {
        // %APPDATA%\VintagestoryData\Mods
        std::env::var_os("APPDATA").map(|appdata| {
            let mut p = PathBuf::from(appdata);
            p.push("VintagestoryData");
            p.push("Mods");
            p
        })
    } else if cfg!(target_os = "macos") {
        // ~/Library/Application Support/VintagestoryData/Mods
        dirs::home_dir().map(|mut p| {
            p.push("Library");
            p.push("Application Support");
            p.push("VintagestoryData");
            p.push("Mods");
            p
        })
    } else {
        // Linux: ~/.config/VintagestoryData/Mods (most common) — fallback to XDG
        let xdg = std::env::var_os("XDG_CONFIG_HOME")
            .map(PathBuf::from)
            .or_else(|| dirs::home_dir().map(|mut p| {
                p.push(".config");
                p
            }));
        xdg.map(|mut p| {
            p.push("VintagestoryData");
            p.push("Mods");
            p
        })
    }
}

/// App-specific cache directory.
pub fn cache_dir() -> AppResult<PathBuf> {
    let base = dirs::data_local_dir()
        .or_else(dirs::home_dir)
        .ok_or_else(|| AppError::Generic("Aucun dossier local trouve".into()))?;
    let mut p = base;
    p.push("VintagePack");
    p.push("cache");
    Ok(p)
}

/// App-specific config directory (stores profiles).
pub fn config_dir() -> AppResult<PathBuf> {
    let base = dirs::config_dir()
        .or_else(dirs::home_dir)
        .ok_or_else(|| AppError::Generic("Aucun dossier config trouve".into()))?;
    let mut p = base;
    p.push("VintagePack");
    Ok(p)
}

#[tauri::command]
pub async fn detect_mods_folder() -> AppResult<ModsFolderInfo> {
    let default = default_mods_folder().ok_or_else(|| AppError::Generic("OS non supporte".into()))?;
    let exists = default.exists();
    Ok(ModsFolderInfo {
        path: default.to_string_lossy().into_owned(),
        exists,
        auto_detected: true,
    })
}

#[tauri::command]
pub async fn pick_mods_folder(app: AppHandle) -> AppResult<Option<String>> {
    // tauri_plugin_dialog v2 - blocking_pick_folder via channel.
    let (tx, rx) = tokio::sync::oneshot::channel();
    app.dialog().file().pick_folder(move |path| {
        let _ = tx.send(path);
    });
    let picked = rx.await.map_err(|_| AppError::Generic("Dialog channel closed".into()))?;
    Ok(picked.map(|p| p.to_string()))
}

#[tauri::command]
pub async fn open_folder(path: String) -> AppResult<()> {
    let p = Path::new(&path);
    if !p.exists() {
        return Err(AppError::Generic("Le dossier n'existe pas".into()));
    }
    let path_string = p.to_string_lossy().into_owned();
    tokio::task::spawn_blocking(move || open_native(&path_string))
        .await
        .map_err(|e| AppError::Generic(e.to_string()))?
}

fn open_native(path: &str) -> AppResult<()> {
    #[cfg(target_os = "windows")]
    {
        std::process::Command::new("explorer").arg(path).spawn()?;
    }
    #[cfg(target_os = "macos")]
    {
        std::process::Command::new("open").arg(path).spawn()?;
    }
    #[cfg(all(unix, not(target_os = "macos")))]
    {
        std::process::Command::new("xdg-open").arg(path).spawn()?;
    }
    Ok(())
}
