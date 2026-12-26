# ビルドした exe とライセンスを、配布用の zip にまとめる。先に npm run tauri build を実行しておく。
$ErrorActionPreference = "Stop"

$name = "CodeBasedWireframeCreateTool"
$app = Split-Path $PSScriptRoot
$release = "$app/src-tauri/target/release"
$version = (Get-Content "$app/package.json" -Raw | ConvertFrom-Json).version

# 展開すると、アプリ名のフォルダーが1つできるようにする
$folder = "$release/bundle/zip/$name"
New-Item -ItemType Directory -Force $folder | Out-Null
Copy-Item "$release/$name.exe" $folder
Copy-Item "$app/../LICENSE" "$folder/LICENSE.txt"
Copy-Item "$app/public/third-party-licenses.txt" $folder

Compress-Archive $folder "$release/bundle/zip/${name}_${version}_x64.zip" -Force
Remove-Item $folder -Recurse
