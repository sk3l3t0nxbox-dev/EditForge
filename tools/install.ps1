# EditForge installer - run "Install EditForge.bat" (no admin needed).
# 1) Adds the EditForge panel to every installed After Effects version (Window > EditForge.jsx)
# 2) Installs the bundled fonts for this Windows user
# The panel loads straight from THIS folder, so keep the EditForge folder where it is
# (or run the installer again after moving it).
$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$main = Join-Path $root "EditForge.jsx"
if (-not (Test-Path $main)) { Write-Host "Can't find EditForge.jsx next to this tools folder." -ForegroundColor Red; exit 1 }

$jsPath = ($main -replace '\\', '/') -replace '"', '\"'
$loader = @"
// EditForge loader (written by Install EditForge.bat). The panel's code lives in:
// $jsPath
(function (thisObj) {
    var main = new File("$jsPath");
    if (!main.exists) main = new File(Folder.myDocuments.fsName + "/EditForge/EditForge.jsx");
    if (!main.exists) { alert("EditForge: can't find the EditForge folder.\nRun 'Install EditForge.bat' again from the folder's new location."); return; }
    try { `$.evalFile(main); `$.global.EF.buildUI(thisObj); }
    catch (e) { alert("EditForge failed to load:\n" + e.message + (e.line ? " (line " + e.line + ")" : "")); }
})(this);
"@

$aeRoot = Join-Path $env:APPDATA "Adobe\After Effects"
$versions = @()
if (Test-Path $aeRoot) {
    $versions = Get-ChildItem $aeRoot -Directory | Where-Object { $_.Name -match '^\d+\.\d+$' -and [double]$_.Name -ge 23 }
}
if (-not $versions) {
    Write-Host "No After Effects 2023+ settings folder found. Open After Effects once, close it, then run this installer again." -ForegroundColor Yellow
} else {
    $utf8 = New-Object System.Text.UTF8Encoding($false)
    foreach ($v in $versions) {
        $dir = Join-Path $v.FullName "Scripts\ScriptUI Panels"
        New-Item -ItemType Directory -Force -Path $dir | Out-Null
        [System.IO.File]::WriteAllText((Join-Path $dir "EditForge.jsx"), $loader, $utf8)
        Write-Host "Panel installed for After Effects $($v.Name)" -ForegroundColor Green
    }
}

& (Join-Path $PSScriptRoot "install-fonts.ps1")

Write-Host ""
Write-Host "Done! Now:" -ForegroundColor Cyan
Write-Host "  1. Restart After Effects."
Write-Host "  2. Edit > Preferences > Scripting & Expressions > tick 'Allow Scripts to Write Files and Access Network'."
Write-Host "  3. Window > EditForge.jsx  (dock it wherever you like)."
