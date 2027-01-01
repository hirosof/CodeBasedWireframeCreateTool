use std::path::{Path, absolute};
use std::sync::Mutex;

use tauri::utils::config::{AppDirectoriesOverride, AppDirectoryOverrides, Config};
use tauri::{AppHandle, Emitter, Manager, State};
use tauri_plugin_fs::FsExt;

/// ダブルクリックなどで渡されたファイルの場所。画面が受け取るまで置いておく
#[derive(Default)]
struct PassedFiles(Mutex<Vec<String>>);

/// 渡されたファイルを、画面に渡す。一度渡したものは残さない
#[tauri::command]
fn take_passed_files(files: State<PassedFiles>) -> Vec<String> {
    std::mem::take(&mut files.0.lock().unwrap())
}

/// 起動のときの引数から、ファイルの場所を受け取る。cwd は、相対的な場所の基準
fn receive_files(app: &AppHandle, args: impl Iterator<Item = String>, cwd: &Path) {
    for arg in args.skip(1).filter(|arg| !arg.starts_with('-')) {
        // 同じファイルかどうかを文字で比べるため、書き方をそろえる
        let Ok(path) = absolute(cwd.join(arg)) else {
            continue;
        };
        if path.is_file() {
            let _ = app.fs_scope().allow_file(&path);
        }
        let files = app.state::<PassedFiles>();
        files
            .0
            .lock()
            .unwrap()
            .push(path.to_string_lossy().into_owned());
    }
}

/// すでに起動しているときに、もう一度起動された。今のウィンドウで受け取り、前に出す
fn handle_second_launch(app: &AppHandle, args: Vec<String>, cwd: String) {
    receive_files(app, args.into_iter(), Path::new(&cwd));
    let _ = app.emit("files-passed", ());
    if let Some(window) = app.get_webview_window("main") {
        let _ = window.unminimize();
        let _ = window.set_focus();
    }
}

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

    let mut builder = tauri::Builder::default();
    // 開発版は識別子が同じため、外さないと、リリース版と同時に使えない。ほかのプラグインより先に登録する
    if !tauri::is_dev() {
        builder = builder.plugin(tauri_plugin_single_instance::init(handle_second_launch));
    }

    builder
        .manage(PassedFiles::default())
        .invoke_handler(tauri::generate_handler![take_passed_files])
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        // 利用者が選んだファイルへの許可を、次回の起動後も保つ（fs より後に登録する）
        .plugin(tauri_plugin_persisted_scope::init())
        .setup(|app| {
            let args = std::env::args_os().map(|arg| arg.to_string_lossy().into_owned());
            receive_files(app.handle(), args, &std::env::current_dir()?);
            Ok(())
        })
        .run(context)
        .expect("error while running tauri application");
}
