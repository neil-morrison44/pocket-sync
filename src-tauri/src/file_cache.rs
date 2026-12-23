use log::trace;
use std::hash::{Hash, Hasher};
use std::{path::PathBuf, time::SystemTime};
use tokio::fs::create_dir_all;
use tokio::{fs::File, io};

pub static FILE_CACHE_FOLDER: &str = "file_caches";

pub async fn clear_file_caches(cache_dir: &PathBuf) -> io::Result<()> {
    let file_cache_dir = cache_dir;
    if file_cache_dir.exists() {
        tokio::fs::remove_dir_all(file_cache_dir).await?;
    }
    Ok(())
}

pub async fn get_file_with_cache(path: &PathBuf, cache_dir: &PathBuf) -> io::Result<File> {
    let file = tokio::fs::File::open(&path).await?;
    // Causes a permission error in Windows for some reason
    // file.sync_all().await?;
    let metadata = file.metadata().await?;
    let file_cache_dir = cache_dir.join(FILE_CACHE_FOLDER);

    match (&metadata.modified(), *&metadata.len()) {
        (Ok(modified), 1_000..=u64::MAX) => {
            let cache_path = if let Some(existing_config_path) =
                find_in_cache(&path.into(), &modified, &file_cache_dir).await
            {
                Some(existing_config_path)
            } else {
                trace!("Writing to Cache");
                write_to_cache(path, modified, &file_cache_dir).await
            };

            if let Some(cache_path) = cache_path {
                drop(file);
                let cached_file = tokio::fs::File::open(&cache_path).await?;
                // cached_file.sync_all().await?;
                trace!("Returning cached file {cache_path:?}");
                return Ok(cached_file);
            }
        }
        _ => {}
    };

    Ok(file)
}

async fn find_in_cache(
    path: &PathBuf,
    modified: &SystemTime,
    cache_dir: &PathBuf,
) -> Option<PathBuf> {
    let file_name = generate_filename_hash(path, modified);
    let file_path = cache_dir.join(file_name);
    file_path.exists().then(|| file_path)
}

async fn write_to_cache(
    path: &PathBuf,
    modified: &SystemTime,
    file_cache_dir: &PathBuf,
) -> Option<PathBuf> {
    let file_name = generate_filename_hash(path, modified);
    if !file_cache_dir.exists() {
        if let Err(err) = create_dir_all(&file_cache_dir).await {
            println!(
                "Error creating {} as file cache {}",
                &file_cache_dir.display(),
                err
            );
            return None;
        }
    }
    let cache_path = file_cache_dir.join(file_name);

    tokio::fs::copy(path, &cache_path)
        .await
        .ok()
        .and_then(|_| Some(cache_path))
}

fn generate_filename_hash(path: &PathBuf, time: &SystemTime) -> String {
    let mut hasher = std::collections::hash_map::DefaultHasher::new();
    path.hash(&mut hasher);
    time.hash(&mut hasher);
    format!("{:x}.bin", hasher.finish())
}

#[cfg(test)]
mod tests {
    use super::*;
    use tokio::io::AsyncReadExt;

    #[tokio::test]
    async fn caches_files_when_app_cache_dir_does_not_exist() {
        let temp = tempfile::tempdir().unwrap();
        let path = temp.path().join("source.bin");
        let cache_dir = temp.path().join("app").join("cache");
        let data = vec![42u8; 1024];
        tokio::fs::write(&path, &data).await.unwrap();

        let mut file = get_file_with_cache(&path, &cache_dir).await.unwrap();
        let mut contents = Vec::new();
        file.read_to_end(&mut contents).await.unwrap();
        assert_eq!(contents, data);

        let modified = tokio::fs::metadata(&path)
            .await
            .unwrap()
            .modified()
            .unwrap();
        let cached = cache_dir
            .join(FILE_CACHE_FOLDER)
            .join(generate_filename_hash(&path, &modified));
        assert_eq!(tokio::fs::read(cached).await.unwrap(), data);
    }
}
