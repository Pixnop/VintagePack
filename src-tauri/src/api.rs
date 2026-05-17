use crate::error::AppResult;
use crate::state::AppState;
use serde::{Deserialize, Serialize};
use tauri::State;

const API_BASE: &str = "https://mods.vintagestory.at/api";

/* ---------- API v1 raw types ---------- */

#[derive(Deserialize)]
struct ApiV1ModsResponse {
    #[serde(default)]
    statuscode: String,
    mods: Vec<ApiV1Mod>,
}

#[derive(Deserialize)]
struct ApiV1Mod {
    modid: i64,
    assetid: i64,
    downloads: i64,
    follows: i64,
    trendingpoints: i64,
    comments: i64,
    name: String,
    summary: String,
    modidstrs: Vec<String>,
    author: String,
    #[serde(default)]
    urlalias: Option<String>,
    side: String,
    #[serde(rename = "type")]
    type_: String,
    #[serde(default)]
    logo: Option<String>,
    #[serde(default)]
    tags: Vec<String>,
    lastreleased: String,
}

// JSON wrapper: "mod" is a reserved word, hence the manual Deserialize.
impl<'de> Deserialize<'de> for ApiV1ModDetailsResponseShim {
    fn deserialize<D>(d: D) -> Result<Self, D::Error>
    where
        D: serde::Deserializer<'de>,
    {
        #[derive(Deserialize)]
        struct Inner {
            #[serde(default)]
            statuscode: String,
            #[serde(rename = "mod")]
            mod_: ApiV1ModDetails,
        }
        let v = Inner::deserialize(d)?;
        Ok(ApiV1ModDetailsResponseShim {
            statuscode: v.statuscode,
            mod_: v.mod_,
        })
    }
}

struct ApiV1ModDetailsResponseShim {
    #[allow(dead_code)]
    statuscode: String,
    mod_: ApiV1ModDetails,
}

#[derive(Deserialize)]
struct ApiV1ModDetails {
    modid: i64,
    assetid: i64,
    name: String,
    #[serde(default)]
    text: String,
    author: String,
    side: String,
    #[serde(rename = "type")]
    type_: String,
    #[serde(default)]
    logo: Option<String>,
    /// /api/mod/:id returns `logofile` instead of `logo`. Accept both.
    #[serde(default)]
    logofile: Option<String>,
    #[serde(default)]
    tags: Vec<String>,
    #[serde(default)]
    downloads: i64,
    #[serde(default)]
    follows: i64,
    #[serde(default)]
    trendingpoints: i64,
    #[serde(default)]
    comments: i64,
    #[serde(default)]
    releases: Vec<ApiV1Release>,
    #[serde(default)]
    homepageurl: Option<String>,
    #[serde(default)]
    sourcecodeurl: Option<String>,
    #[serde(default)]
    summary: Option<String>,
    #[serde(default)]
    lastreleased: Option<String>,
    #[serde(default)]
    urlalias: Option<String>,
    #[serde(default)]
    modidstrs: Vec<String>,
}

#[derive(Deserialize)]
struct ApiV1Release {
    releaseid: i64,
    filename: String,
    fileid: i64,
    /// VS ModDB API is inconsistent: for some mods this is a list of
    /// {tagid, name, color} objects (typical for older mods), for others it's
    /// a plain list of strings (typical for newer "Fork" mods that adopted
    /// the simpler format). We accept both shapes and normalise downstream.
    #[serde(default)]
    tags: Vec<ApiV1ReleaseTagAny>,
    #[serde(default)]
    modversion: String,
    #[serde(default)]
    created: String,
}

#[derive(Deserialize, Clone)]
#[serde(untagged)]
enum ApiV1ReleaseTagAny {
    Object {
        #[serde(default)]
        name: String,
    },
    String(String),
}

impl ApiV1ReleaseTagAny {
    fn into_name(self) -> String {
        match self {
            ApiV1ReleaseTagAny::Object { name } => name,
            ApiV1ReleaseTagAny::String(s) => s,
        }
    }
}

/* ---------- Output types (mirror src/types/mod.ts) ---------- */

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct ModRelease {
    pub releaseid: i64,
    pub fileid: i64,
    pub filename: String,
    pub modversion: String,
    pub created: String,
    pub game_tags: Vec<String>,
}

impl ModRelease {
    fn from_api(r: ApiV1Release) -> Self {
        let game_tags: Vec<String> = r
            .tags
            .into_iter()
            .map(ApiV1ReleaseTagAny::into_name)
            .filter(|s| !s.is_empty())
            .collect();
        ModRelease {
            releaseid: r.releaseid,
            fileid: r.fileid,
            filename: r.filename,
            modversion: r.modversion,
            created: r.created,
            game_tags,
        }
    }
}

#[derive(Serialize)]
pub struct Mod {
    pub modid: i64,
    pub assetid: i64,
    pub modidstr: String,
    pub name: String,
    pub summary: String,
    pub author: String,
    pub side: String,
    #[serde(rename = "type")]
    pub type_: String,
    pub logo: Option<String>,
    pub tags: Vec<String>,
    pub downloads: i64,
    pub follows: i64,
    pub trendingpoints: i64,
    pub comments: i64,
    pub lastreleased: String,
    pub latest: Option<ModRelease>,
    pub releases: Vec<ModRelease>,
}

#[derive(Serialize)]
pub struct ModDetails {
    #[serde(flatten)]
    pub base: Mod,
    pub text: String,
    pub homepageurl: Option<String>,
    pub sourcecodeurl: Option<String>,
}

fn modidstr_for(modid: i64, urlalias: Option<&str>, modidstrs: &[String]) -> String {
    modidstrs
        .first()
        .cloned()
        .or_else(|| urlalias.map(|s| s.to_string()))
        .unwrap_or_else(|| modid.to_string())
}

/* ---------- Tauri commands ---------- */

#[tauri::command]
pub async fn search_mods(state: State<'_, AppState>) -> AppResult<Vec<Mod>> {
    let url = format!("{API_BASE}/mods");
    let resp: ApiV1ModsResponse = state.http.get(&url).send().await?.error_for_status()?.json().await?;
    if !resp.statuscode.is_empty() && resp.statuscode != "200" {
        return Err(format!("API statuscode {}", resp.statuscode).into());
    }
    let mods = resp
        .mods
        .into_iter()
        .map(|m| Mod {
            modid: m.modid,
            assetid: m.assetid,
            modidstr: modidstr_for(m.modid, m.urlalias.as_deref(), &m.modidstrs),
            name: m.name,
            summary: m.summary,
            author: m.author,
            side: m.side,
            type_: m.type_,
            logo: m.logo,
            tags: m.tags,
            downloads: m.downloads,
            follows: m.follows,
            trendingpoints: m.trendingpoints,
            comments: m.comments,
            lastreleased: m.lastreleased,
            latest: None,
            releases: vec![],
        })
        .collect();
    Ok(mods)
}

#[tauri::command]
pub async fn get_mod_details(
    state: State<'_, AppState>,
    modidstr: String,
) -> AppResult<ModDetails> {
    let url = format!("{API_BASE}/mod/{}", urlencode(&modidstr));
    let shim: ApiV1ModDetailsResponseShim = state
        .http
        .get(&url)
        .send()
        .await?
        .error_for_status()?
        .json()
        .await?;
    let d = shim.mod_;
    let releases: Vec<ModRelease> = d.releases.into_iter().map(ModRelease::from_api).collect();
    let latest = releases.first().map(|r| ModRelease {
        releaseid: r.releaseid,
        fileid: r.fileid,
        filename: r.filename.clone(),
        modversion: r.modversion.clone(),
        created: r.created.clone(),
        game_tags: r.game_tags.clone(),
    });
    let base = Mod {
        modid: d.modid,
        assetid: d.assetid,
        modidstr: modidstr_for(d.modid, d.urlalias.as_deref(), &d.modidstrs),
        name: d.name,
        summary: d.summary.unwrap_or_default(),
        author: d.author,
        side: d.side,
        type_: d.type_,
        logo: d.logo.or(d.logofile),
        tags: d.tags,
        downloads: d.downloads,
        follows: d.follows,
        trendingpoints: d.trendingpoints,
        comments: d.comments,
        lastreleased: d.lastreleased.unwrap_or_default(),
        latest,
        releases,
    };
    Ok(ModDetails {
        base,
        text: d.text,
        homepageurl: d.homepageurl,
        sourcecodeurl: d.sourcecodeurl,
    })
}

fn urlencode(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for b in s.bytes() {
        match b {
            b'a'..=b'z' | b'A'..=b'Z' | b'0'..=b'9' | b'-' | b'_' | b'.' | b'~' => out.push(b as char),
            _ => out.push_str(&format!("%{b:02X}")),
        }
    }
    out
}
