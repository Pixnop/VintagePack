use crate::error::{AppError, AppResult};
use crate::paths;
use crate::state::AppState;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;
use std::fs::File;
use std::io::{Cursor, Read};
use std::path::{Path, PathBuf};
use tauri::State;

const DOWNLOAD_BASE: &str = "https://mods.vintagestory.at/download";

#[derive(Serialize, Deserialize, Clone, Debug)]
#[serde(rename_all = "camelCase")]
pub struct ParsedModinfo {
    pub modid: String,
    pub name: Option<String>,
    pub version: Option<String>,
    pub side: Option<String>,
    /// Map of dependency modid -> required version (or "*").
    pub deps: HashMap<String, String>,
    pub parsed_at: String,
}

pub fn extract_from_zip_bytes(zip_bytes: &[u8]) -> AppResult<ParsedModinfo> {
    let cursor = Cursor::new(zip_bytes);
    let mut archive = zip::ZipArchive::new(cursor).map_err(|e| AppError::Zip(e.to_string()))?;

    // Find modinfo.json with shallowest path (root preferred).
    let mut best: Option<(usize, usize)> = None; // (index, depth)
    for i in 0..archive.len() {
        let file = archive.by_index(i).map_err(|e| AppError::Zip(e.to_string()))?;
        let name = file.name().to_lowercase();
        if name.ends_with("modinfo.json") {
            let depth = name.matches('/').count();
            if best.map_or(true, |(_, d)| depth < d) {
                best = Some((i, depth));
            }
        }
    }
    let (idx, _) = best.ok_or_else(|| AppError::Modinfo("modinfo.json absent du ZIP".into()))?;

    let mut entry = archive.by_index(idx).map_err(|e| AppError::Zip(e.to_string()))?;
    let mut buf = Vec::with_capacity(entry.size() as usize);
    entry.read_to_end(&mut buf)?;
    drop(entry);

    parse_modinfo_bytes(&buf)
}

pub fn extract_from_zip_path(path: &Path) -> AppResult<ParsedModinfo> {
    let mut f = File::open(path)?;
    let mut bytes = Vec::new();
    f.read_to_end(&mut bytes)?;
    extract_from_zip_bytes(&bytes)
}

/// Vintage Story modinfo.json is JSON5-ish. We sanitise then parse.
fn parse_modinfo_bytes(raw: &[u8]) -> AppResult<ParsedModinfo> {
    let text = strip_bom(std::str::from_utf8(raw).map_err(|e| AppError::Modinfo(e.to_string()))?);
    let cleaned = loose_json_to_strict(text);
    let value: Value = serde_json::from_str(&cleaned)
        .map_err(|e| AppError::Modinfo(format!("parse: {e}")))?;
    let obj = value.as_object().ok_or_else(|| AppError::Modinfo("modinfo non-objet".into()))?;

    let modid = get_ci_str(obj, "modid")
        .map(|s| s.trim().to_lowercase())
        .filter(|s| !s.is_empty())
        .ok_or_else(|| AppError::Modinfo("modid manquant".into()))?;

    let name = get_ci_str(obj, "name");
    let version = get_ci_str(obj, "version");
    let side = get_ci_str(obj, "side");

    let mut deps: HashMap<String, String> = HashMap::new();
    if let Some(d) = get_ci(obj, "dependencies") {
        if let Some(map) = d.as_object() {
            for (k, v) in map {
                let id = k.trim().to_lowercase();
                if id.is_empty() || id == "game" {
                    continue;
                }
                let ver = v.as_str().unwrap_or("*").to_string();
                deps.insert(id, ver);
            }
        } else if let Some(arr) = d.as_array() {
            for item in arr {
                let id = item.get("modid")
                    .or_else(|| item.get("ModId"))
                    .and_then(|v| v.as_str())
                    .map(|s| s.trim().to_lowercase());
                if let Some(id) = id {
                    if id.is_empty() || id == "game" {
                        continue;
                    }
                    let ver = item.get("version")
                        .or_else(|| item.get("Version"))
                        .and_then(|v| v.as_str())
                        .unwrap_or("*")
                        .to_string();
                    deps.insert(id, ver);
                }
            }
        }
    }

    Ok(ParsedModinfo {
        modid,
        name,
        version,
        side,
        deps,
        parsed_at: chrono_now_rfc3339(),
    })
}

fn chrono_now_rfc3339() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};
    let secs = SystemTime::now().duration_since(UNIX_EPOCH).unwrap_or_default().as_secs();
    // Minimal RFC3339-ish formatter to avoid pulling chrono.
    // SystemTime → struct {Y, M, D, h, m, s} via algorithm.
    let (y, mo, d, h, mi, s) = unix_to_ymdhms(secs as i64);
    format!("{y:04}-{mo:02}-{d:02}T{h:02}:{mi:02}:{s:02}Z")
}

fn unix_to_ymdhms(t: i64) -> (i32, u32, u32, u32, u32, u32) {
    let secs = t.rem_euclid(86_400) as u32;
    let days = t.div_euclid(86_400);
    let (h, rem) = (secs / 3600, secs % 3600);
    let (mi, s) = (rem / 60, rem % 60);

    let mut y: i32 = 1970;
    let mut days = days as i64;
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
    let mut mo: u32 = 0;
    for (i, len) in m_len.iter().enumerate() {
        if days < *len as i64 {
            mo = i as u32 + 1;
            break;
        }
        days -= *len as i64;
    }
    (y, mo, days as u32 + 1, h, mi, s)
}

fn is_leap(y: i32) -> bool {
    (y % 4 == 0 && y % 100 != 0) || y % 400 == 0
}

fn strip_bom(s: &str) -> &str {
    s.strip_prefix('\u{FEFF}').unwrap_or(s)
}

fn loose_json_to_strict(input: &str) -> String {
    let mut s = input.to_string();
    s = strip_block_comments(&s);
    s = strip_line_comments(&s);
    s = strip_trailing_commas(&s);
    s = single_to_double_quoted_keys_and_values(&s);
    s
}

fn strip_block_comments(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let bytes = s.as_bytes();
    let mut i = 0;
    let mut in_str = false;
    let mut esc = false;
    while i < bytes.len() {
        let c = bytes[i];
        if in_str {
            out.push(c as char);
            if esc {
                esc = false;
            } else if c == b'\\' {
                esc = true;
            } else if c == b'"' {
                in_str = false;
            }
            i += 1;
            continue;
        }
        if c == b'"' {
            in_str = true;
            out.push('"');
            i += 1;
            continue;
        }
        if c == b'/' && i + 1 < bytes.len() && bytes[i + 1] == b'*' {
            i += 2;
            while i + 1 < bytes.len() && !(bytes[i] == b'*' && bytes[i + 1] == b'/') {
                i += 1;
            }
            i += 2;
            continue;
        }
        out.push(c as char);
        i += 1;
    }
    out
}

fn strip_line_comments(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let bytes = s.as_bytes();
    let mut i = 0;
    let mut in_str = false;
    let mut esc = false;
    while i < bytes.len() {
        let c = bytes[i];
        if in_str {
            out.push(c as char);
            if esc {
                esc = false;
            } else if c == b'\\' {
                esc = true;
            } else if c == b'"' {
                in_str = false;
            }
            i += 1;
            continue;
        }
        if c == b'"' {
            in_str = true;
            out.push('"');
            i += 1;
            continue;
        }
        if c == b'/' && i + 1 < bytes.len() && bytes[i + 1] == b'/' {
            while i < bytes.len() && bytes[i] != b'\n' {
                i += 1;
            }
            continue;
        }
        out.push(c as char);
        i += 1;
    }
    out
}

fn strip_trailing_commas(s: &str) -> String {
    // Replace ",}" and ",]" with "}" and "]" outside strings.
    let mut out = String::with_capacity(s.len());
    let bytes = s.as_bytes();
    let mut i = 0;
    let mut in_str = false;
    let mut esc = false;
    while i < bytes.len() {
        let c = bytes[i];
        if in_str {
            out.push(c as char);
            if esc {
                esc = false;
            } else if c == b'\\' {
                esc = true;
            } else if c == b'"' {
                in_str = false;
            }
            i += 1;
            continue;
        }
        if c == b'"' {
            in_str = true;
            out.push('"');
            i += 1;
            continue;
        }
        if c == b',' {
            let mut j = i + 1;
            while j < bytes.len() && (bytes[j] == b' ' || bytes[j] == b'\t' || bytes[j] == b'\n' || bytes[j] == b'\r') {
                j += 1;
            }
            if j < bytes.len() && (bytes[j] == b'}' || bytes[j] == b']') {
                i = j;
                continue;
            }
        }
        out.push(c as char);
        i += 1;
    }
    out
}

/// Replace single-quoted JSON strings with double-quoted (very common in VS modinfo).
fn single_to_double_quoted_keys_and_values(s: &str) -> String {
    let bytes = s.as_bytes();
    let mut out = String::with_capacity(s.len());
    let mut i = 0;
    let mut in_double = false;
    let mut esc = false;
    while i < bytes.len() {
        let c = bytes[i];
        if in_double {
            out.push(c as char);
            if esc {
                esc = false;
            } else if c == b'\\' {
                esc = true;
            } else if c == b'"' {
                in_double = false;
            }
            i += 1;
            continue;
        }
        if c == b'"' {
            in_double = true;
            out.push('"');
            i += 1;
            continue;
        }
        if c == b'\'' {
            out.push('"');
            i += 1;
            // copy until next unescaped '
            let mut local_esc = false;
            while i < bytes.len() {
                let cc = bytes[i];
                if local_esc {
                    out.push(cc as char);
                    local_esc = false;
                    i += 1;
                    continue;
                }
                if cc == b'\\' {
                    out.push('\\');
                    local_esc = true;
                    i += 1;
                    continue;
                }
                if cc == b'\'' {
                    out.push('"');
                    i += 1;
                    break;
                }
                if cc == b'"' {
                    out.push('\\');
                    out.push('"');
                    i += 1;
                    continue;
                }
                out.push(cc as char);
                i += 1;
            }
            continue;
        }
        out.push(c as char);
        i += 1;
    }
    out
}

fn get_ci<'a>(obj: &'a serde_json::Map<String, Value>, key: &str) -> Option<&'a Value> {
    let lower = key.to_lowercase();
    obj.iter().find(|(k, _)| k.to_lowercase() == lower).map(|(_, v)| v)
}

fn get_ci_str(obj: &serde_json::Map<String, Value>, key: &str) -> Option<String> {
    get_ci(obj, key).and_then(|v| v.as_str().map(|s| s.to_string()))
}

/* ---------- Tauri commands ---------- */

/// Extract modinfo from a remote release by fileid. Downloads the FULL zip
/// (simpler and reliable). Use the cached variant when possible.
#[tauri::command]
pub async fn extract_modinfo(
    state: State<'_, AppState>,
    fileid: i64,
) -> AppResult<ParsedModinfo> {
    let url = format!("{DOWNLOAD_BASE}?fileid={fileid}");
    let bytes = state
        .http
        .get(&url)
        .send()
        .await?
        .error_for_status()?
        .bytes()
        .await?;
    extract_from_zip_bytes(&bytes)
}

/// Same as extract_modinfo but persists the result to the app cache directory
/// keyed by releaseid. Returns the cached value on subsequent calls.
#[tauri::command]
pub async fn extract_modinfo_cached(
    state: State<'_, AppState>,
    fileid: i64,
    releaseid: i64,
) -> AppResult<ParsedModinfo> {
    let cache_dir = paths::cache_dir()?;
    let cache_file: PathBuf = cache_dir.join(format!("release-{releaseid}.json"));
    if cache_file.exists() {
        if let Ok(text) = std::fs::read_to_string(&cache_file) {
            if let Ok(parsed) = serde_json::from_str::<ParsedModinfo>(&text) {
                return Ok(parsed);
            }
        }
    }
    let info = extract_modinfo(state, fileid).await?;
    std::fs::create_dir_all(&cache_dir)?;
    let text = serde_json::to_string(&info)?;
    std::fs::write(&cache_file, text)?;
    Ok(info)
}

