use crate::error::AppResult;
use crate::paths;
use serde::{Deserialize, Serialize};
use std::path::PathBuf;

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct ProfilePackEntry {
    pub modidstr: String,
    pub fileid: i64,
    pub filename: String,
    pub modversion: String,
    #[serde(default)]
    pub added_as: Option<String>,
    #[serde(default)]
    pub parent_modid: Option<String>,
    #[serde(default)]
    pub pinned: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct Profile {
    pub id: String,
    pub name: String,
    #[serde(default)]
    pub description: String,
    #[serde(default)]
    pub game_version: Option<String>,
    /// Path to the mods folder bound to this profile.
    /// If null, the global "auto-detect" folder is used.
    #[serde(default)]
    pub folder: Option<String>,
    pub entries: Vec<ProfilePackEntry>,
    pub created_at: String,
    pub updated_at: String,
}

fn profiles_dir() -> AppResult<PathBuf> {
    let mut p = paths::config_dir()?;
    p.push("profiles");
    std::fs::create_dir_all(&p)?;
    Ok(p)
}

fn slugify(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for c in s.chars() {
        if c.is_ascii_alphanumeric() {
            out.push(c.to_ascii_lowercase());
        } else if !out.ends_with('-') {
            out.push('-');
        }
    }
    let trimmed: String = out.trim_matches('-').chars().take(48).collect();
    if trimmed.is_empty() {
        "profile".into()
    } else {
        trimmed
    }
}

#[tauri::command]
pub async fn list_profiles() -> AppResult<Vec<Profile>> {
    let dir = profiles_dir()?;
    let mut out = Vec::new();
    for entry in std::fs::read_dir(&dir)?.flatten() {
        let path = entry.path();
        if !path.is_file() {
            continue;
        }
        if path.extension().and_then(|e| e.to_str()) != Some("json") {
            continue;
        }
        let text = std::fs::read_to_string(&path)?;
        match serde_json::from_str::<Profile>(&text) {
            Ok(p) => out.push(p),
            Err(e) => eprintln!("Profil illisible {path:?}: {e}"),
        }
    }
    out.sort_by(|a, b| a.name.to_lowercase().cmp(&b.name.to_lowercase()));
    Ok(out)
}

#[tauri::command]
pub async fn save_profile(mut profile: Profile) -> AppResult<Profile> {
    if profile.id.is_empty() {
        profile.id = slugify(&profile.name);
    }
    if profile.created_at.is_empty() {
        profile.created_at = now_iso();
    }
    profile.updated_at = now_iso();

    let dir = profiles_dir()?;
    let path = dir.join(format!("{}.json", profile.id));
    let text = serde_json::to_string_pretty(&profile)?;
    std::fs::write(&path, text)?;
    Ok(profile)
}

#[tauri::command]
pub async fn load_profile(id: String) -> AppResult<Profile> {
    let dir = profiles_dir()?;
    let path = dir.join(format!("{id}.json"));
    let text = std::fs::read_to_string(&path)?;
    let profile: Profile = serde_json::from_str(&text)?;
    Ok(profile)
}

#[tauri::command]
pub async fn delete_profile(id: String) -> AppResult<()> {
    let dir = profiles_dir()?;
    let path = dir.join(format!("{id}.json"));
    if path.exists() {
        std::fs::remove_file(&path)?;
    }
    Ok(())
}

#[tauri::command]
pub async fn get_app_dir() -> AppResult<String> {
    Ok(paths::config_dir()?.to_string_lossy().into_owned())
}

fn now_iso() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64;
    // Mirror modinfo::unix_to_ymdhms but avoid cross-module exposure.
    let day = secs.div_euclid(86_400);
    let sec_of_day = secs.rem_euclid(86_400) as u32;
    let h = sec_of_day / 3600;
    let m = (sec_of_day % 3600) / 60;
    let s = sec_of_day % 60;
    let (y, mo, d) = days_to_ymd(day);
    format!("{y:04}-{mo:02}-{d:02}T{h:02}:{m:02}:{s:02}Z")
}

fn days_to_ymd(mut days: i64) -> (i32, u32, u32) {
    let mut y: i32 = 1970;
    loop {
        let dy = if is_leap(y) { 366 } else { 365 };
        if days >= dy as i64 {
            days -= dy as i64;
            y += 1;
        } else {
            break;
        }
    }
    let m_len = if is_leap(y) {
        [31u32, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    } else {
        [31u32, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
    };
    for (i, len) in m_len.iter().enumerate() {
        if days < *len as i64 {
            return (y, i as u32 + 1, days as u32 + 1);
        }
        days -= *len as i64;
    }
    (y, 12, 31)
}

fn is_leap(y: i32) -> bool {
    (y % 4 == 0 && y % 100 != 0) || y % 400 == 0
}
