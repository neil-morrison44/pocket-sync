use log::{debug, info};
use time::format_description::well_known::Rfc3339;

use crate::{PocketSyncState, app_error::AppError};

#[tauri::command(async)]
pub async fn upload_recent_file(state: tauri::State<'_, PocketSyncState>) -> Result<(), AppError> {
    debug!("Command: popular.upload_recent_file");

    let pocket_path = state.0.pocket_path.read().await;
    let recent_file_path = pocket_path.join("System/recent.bin");

    let metadata = tokio::fs::metadata(&recent_file_path).await.unwrap();
    let last_modified = time::OffsetDateTime::from(metadata.created().unwrap());

    let timestamp = last_modified.format(&Rfc3339)?;
    let bytes = tokio::fs::read(&recent_file_path).await?;

    let url =
        format!("https://openfpga-cores.mattpannella.workers.dev/usage?played_at={timestamp}");

    let client = reqwest::Client::new();
    let res = client
        .post(&url)
        .header("Content-Type", "application/octet-stream")
        .body(bytes)
        .send()
        .await?;

    info!("Recent File: {}", res.status());

    Ok(())
}

/*
https://openfpga-cores.mattpannella.workers.dev/usage/cores
https://openfpga-cores.mattpannella.workers.dev/usage/plays (this is the raw rows from the bins with the user ID removed)
*/
