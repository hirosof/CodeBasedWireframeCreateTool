use tauri::utils::config::{AppDirectoriesOverride, AppDirectoryOverrides, Config};

/// `tauri dev` で起動したとき、入れてあるアプリの設定や自動保存の内容に触れないよう、保存先と題名を分ける
fn separate_dev(config: &mut Config) {
    config.app.app_directories_override =
        Some(AppDirectoriesOverride::Directories(AppDirectoryOverrides {
            config: Some("$CONFIG/hirosof/CodeBasedWireframeCreateTool-dev".into()),
            data: Some("$DATA/hirosof/CodeBasedWireframeCreateTool-dev".into()),
            local_data: Some("$LOCALDATA/hirosof/CodeBasedWireframeCreateTool-dev/data".into()),
            ..Default::default()
        }));
    for window in &mut config.app.windows {
        window.title.push_str("（開発版）");
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let mut context = tauri::generate_context!();
    if tauri::is_dev() {
        separate_dev(context.config_mut());
    }

    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        // 利用者が選んだファイルへの許可を、次回の起動後も保つ（fs より後に登録する）
        .plugin(tauri_plugin_persisted_scope::init())
        .run(context)
        .expect("error while running tauri application");
}
