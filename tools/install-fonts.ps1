# EditForge - installs the bundled fonts for the current Windows user only (no admin needed).
# Fonts go to %LOCALAPPDATA%\Microsoft\Windows\Fonts and are registered under HKCU.
# Restart After Effects afterwards so it sees the new fonts.
$ErrorActionPreference = "Stop"
$src = Join-Path $PSScriptRoot "..\assets\fonts"
$dst = Join-Path $env:LOCALAPPDATA "Microsoft\Windows\Fonts"
$reg = "HKCU:\Software\Microsoft\Windows NT\CurrentVersion\Fonts"
New-Item -ItemType Directory -Force -Path $dst | Out-Null
if (-not (Test-Path $reg)) { New-Item -Path $reg -Force | Out-Null }
$installed = 0; $skipped = 0
Get-ChildItem -Path $src -Recurse -Include *.ttf, *.otf | ForEach-Object {
    $target = Join-Path $dst $_.Name
    if (Test-Path $target) { $skipped++; return }
    Copy-Item $_.FullName $target
    $name = [System.IO.Path]::GetFileNameWithoutExtension($_.Name) + " (TrueType)"
    New-ItemProperty -Path $reg -Name $name -Value $target -PropertyType String -Force | Out-Null
    $installed++
}
Write-Output "EditForge fonts: installed $installed, already present $skipped. Restart After Effects to use them."
