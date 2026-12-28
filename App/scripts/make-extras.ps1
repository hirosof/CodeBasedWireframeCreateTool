# Releases に並べる、AI 用の説明（2種類）とブラウザ版の zip を作る。
$ErrorActionPreference = "Stop"

$name = "CodeBasedWireframeCreateTool"
$app = Split-Path $PSScriptRoot
$version = (Get-Content "$app/package.json" -Raw | ConvertFrom-Json).version
$output = "$app/src-tauri/target/release/bundle/extras"
$prefix = "$output/${name}_${version}"

# 前に作ったものを残さない
if (Test-Path $output) { Remove-Item $output -Recurse }
New-Item -ItemType Directory $output | Out-Null

# AI 用の説明
Compress-Archive "$app/../skills/codebased-wireframe" "${prefix}_ai-skill.zip"
Copy-Item "$app/public/ai-guide.md" "${prefix}_ai-guide.md"

# ブラウザ版。どのフォルダーにも置けるように、ファイルを相対パスで参照する
$folder = "$output/${name}_web"
Push-Location $app
try {
    npx vite build --base=./ --outDir $folder
    if ($LASTEXITCODE -ne 0) { throw "ブラウザ版をビルドできませんでした" }
} finally {
    Pop-Location
}
Copy-Item "$app/../LICENSE" "$folder/LICENSE.txt"
Copy-Item "$app/scripts/web-readme.txt" "$folder/README.txt"
Compress-Archive $folder "${prefix}_web.zip"
Remove-Item $folder -Recurse
