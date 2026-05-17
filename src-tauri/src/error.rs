use serde::{Serialize, Serializer};
use thiserror::Error;

/// Application-wide error type. All variants serialize to a stable JSON object
/// so the front-end can match on `kind` and display `message` directly.
#[derive(Error, Debug)]
pub enum AppError {
    #[error("network: {0}")]
    Network(#[from] reqwest::Error),

    #[error("io: {0}")]
    Io(#[from] std::io::Error),

    #[error("json: {0}")]
    Json(#[from] serde_json::Error),

    #[error("zip: {0}")]
    Zip(String),

    #[error("modinfo: {0}")]
    Modinfo(String),

    #[error("{0}")]
    Generic(String),
}

impl AppError {
    pub fn kind(&self) -> &'static str {
        match self {
            AppError::Network(_) => "network",
            AppError::Io(_) => "io",
            AppError::Json(_) => "json",
            AppError::Zip(_) => "zip",
            AppError::Modinfo(_) => "modinfo",
            AppError::Generic(_) => "generic",
        }
    }
}

impl From<anyhow::Error> for AppError {
    fn from(e: anyhow::Error) -> Self {
        AppError::Generic(e.to_string())
    }
}

impl From<String> for AppError {
    fn from(s: String) -> Self {
        AppError::Generic(s)
    }
}

impl From<&str> for AppError {
    fn from(s: &str) -> Self {
        AppError::Generic(s.to_string())
    }
}

impl Serialize for AppError {
    fn serialize<S: Serializer>(&self, s: S) -> Result<S::Ok, S::Error> {
        use serde::ser::SerializeStruct;
        let mut o = s.serialize_struct("AppError", 2)?;
        o.serialize_field("kind", self.kind())?;
        o.serialize_field("message", &self.to_string())?;
        o.end()
    }
}

pub type AppResult<T> = Result<T, AppError>;
