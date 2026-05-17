use crate::error::{AppError, AppResult};
use crate::modinfo::{extract_from_zip_path, ParsedModinfo};
use crate::state::AppState;
use futures::StreamExt;
use serde::{Deserialize, Serialize};
use std::path::{Path, PathBuf};
use std::sync::atomic::Ordering;
use tauri::{AppHandle, Emitter, State};
use tokio::io::AsyncWriteExt;

const DOWNLOAD_BASE: &str = "https://mods.vintagestory.at/download";

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct InstalledMod {
    pub filename: String,
    pub size: u64,
    pub modinfo: Option<ParsedModinfo>,
    pub error: Option<String>,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallItem {
    pub modidstr: String,
    pub fileid: i64,
    pub filename: String,
    #[allow(dead_code)]
    pub modversion: String,
}

#[derive(Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct InstallOptions {
    pub folder: String,
    pub items: Vec<InstallItem>,
    /// If true, replaces existing files matching the target filename.
    /// If false, skips existing files.
    pub overwrite: bool,
    /// If true, removes any .zip in the folder that doesn't belong to the pack.
    pub prune: bool,
}

#[derive(Serialize, Clone)]
#[serde(tag = "kind", rename_all = "kebab-case")]
pub enum InstallEvent {
    Start { total: usize },
    ItemStart {
        index: usize,
        modidstr: String,
        filename: String,
    },
    ItemProgress {
        index: usize,
        modidstr: String,
        received: u64,
        total: Option<u64>,
    },
    ItemDone {
        index: usize,
        modidstr: String,
        skipped: bool,
    },
    ItemError {
        index: usize,
        modidstr: String,
        error: String,
    },
    Pruned {
        filename: String,
    },
    Cancelled,
    Done {
        installed: usize,
        skipped: usize,
        failed: usize,
        pruned: usize,
    },
}

#[tauri::command]
pub async fn list_installed_mods(folder: String) -> AppResult<Vec<InstalledMod>> {
    let dir = PathBuf::from(&folder);
    if !dir.exists() {
        return Ok(vec![]);
    }
    let mut out = Vec::new();
    let entries = std::fs::read_dir(&dir)?;
    for entry in entries.flatten() {
        let path = entry.path();
        if !is_mod_zip(&path) {
            continue;
        }
        let filename = path.file_name().map(|s| s.to_string_lossy().into_owned()).unwrap_or_default();
        let metadata = entry.metadata();
        let size = metadata.as_ref().map(|m| m.len()).unwrap_or(0);
        let (modinfo, err) = match extract_from_zip_path(&path) {
            Ok(info) => (Some(info), None),
            Err(e) => (None, Some(e.to_string())),
        };
        out.push(InstalledMod { filename, size, modinfo, error: err });
    }
    out.sort_by(|a, b| a.filename.to_lowercase().cmp(&b.filename.to_lowercase()));
    Ok(out)
}

fn is_mod_zip(path: &Path) -> bool {
    path.is_file()
        && path.extension()
            .and_then(|e| e.to_str())
            .map(|s| s.eq_ignore_ascii_case("zip"))
            .unwrap_or(false)
}

#[tauri::command]
pub async fn install_modpack(
    app: AppHandle,
    state: State<'_, AppState>,
    options: InstallOptions,
) -> AppResult<()> {
    state.cancel_install.store(false, Ordering::SeqCst);
    let cancel = state.cancel_install.clone();
    let http = state.http.clone();

    let dir = PathBuf::from(&options.folder);
    std::fs::create_dir_all(&dir)?;

    let total = options.items.len();
    app.emit("install:event", InstallEvent::Start { total }).ok();

    let mut installed = 0usize;
    let mut skipped = 0usize;
    let mut failed = 0usize;
    let mut pruned = 0usize;

    for (index, item) in options.items.iter().enumerate() {
        if cancel.load(Ordering::SeqCst) {
            app.emit("install:event", InstallEvent::Cancelled).ok();
            return Ok(());
        }
        app.emit(
            "install:event",
            InstallEvent::ItemStart {
                index,
                modidstr: item.modidstr.clone(),
                filename: item.filename.clone(),
            },
        )
        .ok();

        let target = dir.join(sanitize_filename(&item.filename));

        if target.exists() && !options.overwrite {
            skipped += 1;
            app.emit(
                "install:event",
                InstallEvent::ItemDone {
                    index,
                    modidstr: item.modidstr.clone(),
                    skipped: true,
                },
            )
            .ok();
            continue;
        }

        let tmp = target.with_extension("zip.part");
        match download_to(&http, item.fileid, &tmp, &app, index, &item.modidstr, &cancel).await {
            Ok(_) => {
                if let Err(e) = std::fs::rename(&tmp, &target) {
                    failed += 1;
                    let _ = std::fs::remove_file(&tmp);
                    app.emit(
                        "install:event",
                        InstallEvent::ItemError {
                            index,
                            modidstr: item.modidstr.clone(),
                            error: format!("rename: {e}"),
                        },
                    )
                    .ok();
                    continue;
                }
                installed += 1;
                app.emit(
                    "install:event",
                    InstallEvent::ItemDone {
                        index,
                        modidstr: item.modidstr.clone(),
                        skipped: false,
                    },
                )
                .ok();
            }
            Err(e) => {
                failed += 1;
                let _ = std::fs::remove_file(&tmp);
                app.emit(
                    "install:event",
                    InstallEvent::ItemError {
                        index,
                        modidstr: item.modidstr.clone(),
                        error: e.to_string(),
                    },
                )
                .ok();
            }
        }
    }

    if options.prune && !cancel.load(Ordering::SeqCst) {
        let allowed: std::collections::HashSet<String> = options
            .items
            .iter()
            .map(|i| sanitize_filename(&i.filename))
            .collect();
        if let Ok(entries) = std::fs::read_dir(&dir) {
            for entry in entries.flatten() {
                let path = entry.path();
                if !is_mod_zip(&path) {
                    continue;
                }
                let name = path.file_name().map(|n| n.to_string_lossy().into_owned()).unwrap_or_default();
                if allowed.contains(&name) {
                    continue;
                }
                if std::fs::remove_file(&path).is_ok() {
                    pruned += 1;
                    app.emit("install:event", InstallEvent::Pruned { filename: name }).ok();
                }
            }
        }
    }

    app.emit(
        "install:event",
        InstallEvent::Done {
            installed,
            skipped,
            failed,
            pruned,
        },
    )
    .ok();

    Ok(())
}

#[tauri::command]
pub async fn cancel_install(state: State<'_, AppState>) -> AppResult<()> {
    state.cancel_install.store(true, Ordering::SeqCst);
    Ok(())
}

#[tauri::command]
pub async fn delete_mod_file(folder: String, filename: String) -> AppResult<()> {
    let dir = PathBuf::from(&folder);
    let target = dir.join(sanitize_filename(&filename));
    let canonical_target = std::fs::canonicalize(&target)?;
    let canonical_dir = std::fs::canonicalize(&dir)?;
    if !canonical_target.starts_with(&canonical_dir) {
        return Err(AppError::Generic("Chemin invalide".into()));
    }
    std::fs::remove_file(&canonical_target)?;
    Ok(())
}

async fn download_to(
    http: &reqwest::Client,
    fileid: i64,
    target: &Path,
    app: &AppHandle,
    index: usize,
    modidstr: &str,
    cancel: &std::sync::Arc<std::sync::atomic::AtomicBool>,
) -> AppResult<()> {
    let url = format!("{DOWNLOAD_BASE}?fileid={fileid}");
    let resp = http.get(&url).send().await?.error_for_status()?;
    let total = resp.content_length();
    let mut file = tokio::fs::File::create(target).await?;
    let mut stream = resp.bytes_stream();
    let mut received: u64 = 0;
    let mut next_emit = 0u64;
    while let Some(chunk) = stream.next().await {
        if cancel.load(Ordering::SeqCst) {
            drop(file);
            let _ = tokio::fs::remove_file(target).await;
            return Err(AppError::Generic("Annule".into()));
        }
        let bytes = chunk?;
        file.write_all(&bytes).await?;
        received += bytes.len() as u64;
        if received >= next_emit {
            next_emit = received + 64 * 1024;
            app.emit(
                "install:event",
                InstallEvent::ItemProgress {
                    index,
                    modidstr: modidstr.to_string(),
                    received,
                    total,
                },
            )
            .ok();
        }
    }
    file.flush().await?;
    Ok(())
}

fn sanitize_filename(name: &str) -> String {
    let name = name.replace(['/', '\\'], "_");
    name.chars()
        .map(|c| if c.is_control() || matches!(c, ':' | '*' | '?' | '"' | '<' | '>' | '|') {
            '_'
        } else {
            c
        })
        .collect()
}
