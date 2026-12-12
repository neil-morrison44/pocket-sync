use serde::Serialize;
use std::path::PathBuf;
use std::time::SystemTimeError;
use thiserror::Error;
use time::error::Format;

#[derive(Debug, Error)]
pub enum AppError {
    #[error(transparent)]
    Extism(#[from] extism::Error),

    #[error(transparent)]
    Tauri(#[from] tauri::Error),

    #[error(transparent)]
    Io(#[from] std::io::Error),

    #[error(transparent)]
    AcquireError(#[from] tokio::sync::AcquireError),

    #[error(transparent)]
    Reqwest(#[from] reqwest::Error),

    #[error(transparent)]
    SystemTimeError(#[from] SystemTimeError),

    #[error(transparent)]
    TimeFormatError(#[from] Format),

    #[error("transparent")]
    Serde(#[from] serde_json::Error),

    #[error("Failed to parse JSON file {path}: {source}")]
    JsonFile {
        path: PathBuf,
        #[source]
        source: serde_json::Error,
    },

    #[error("Something went wrong: {0}")]
    Other(String),
}

impl Serialize for AppError {
    fn serialize<S>(&self, serializer: S) -> Result<S::Ok, S::Error>
    where
        S: serde::Serializer,
    {
        serializer.serialize_str(self.to_string().as_ref())
    }
}
