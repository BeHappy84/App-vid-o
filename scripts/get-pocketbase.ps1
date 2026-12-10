# Télécharge la version de PocketBase épinglée dans pb/VERSION (Windows).
# Usage (PowerShell, depuis la racine du dépôt) :
#   powershell -ExecutionPolicy Bypass -File scripts\get-pocketbase.ps1
#
# Étapes : détection du processeur → téléchargement du zip et du fichier de sommes de
# contrôle → vérification SHA-256 → extraction de pocketbase.exe dans pb\.
# $env:PB_DOWNLOAD_BASE permet de changer d'hébergement (voir docs/JOURNAL.md).
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'  # accélère fortement Invoke-WebRequest

$Root = Split-Path -Parent $PSScriptRoot
$PbDir = Join-Path $Root 'pb'
$Version = (Get-Content (Join-Path $PbDir 'VERSION') -Raw).Trim()
$Base = if ($env:PB_DOWNLOAD_BASE) { $env:PB_DOWNLOAD_BASE } else { 'https://github.com/pocketbase/pocketbase/releases/download' }

$Arch = switch ($env:PROCESSOR_ARCHITECTURE) {
  'AMD64' { 'amd64' }
  'ARM64' { 'arm64' }
  default { throw "Processeur non géré : $($env:PROCESSOR_ARCHITECTURE)" }
}

$Exe = Join-Path $PbDir 'pocketbase.exe'
if ((Test-Path $Exe) -and ((& $Exe --version) -match [regex]::Escape($Version))) {
  Write-Host "PocketBase $Version est déjà installé dans pb\."
  exit 0
}

$Zip = "pocketbase_${Version}_windows_${Arch}.zip"
$Tmp = Join-Path ([System.IO.Path]::GetTempPath()) ("pb-" + [guid]::NewGuid())
New-Item -ItemType Directory -Path $Tmp | Out-Null
try {
  Write-Host "Téléchargement de PocketBase $Version (windows/$Arch)..."
  Invoke-WebRequest -Uri "$Base/v$Version/$Zip" -OutFile (Join-Path $Tmp $Zip)
  Invoke-WebRequest -Uri "$Base/v$Version/checksums.txt" -OutFile (Join-Path $Tmp 'checksums.txt')

  Write-Host 'Vérification de la somme de contrôle SHA-256...'
  $Line = Get-Content (Join-Path $Tmp 'checksums.txt') | Where-Object { ($_ -split '\s+')[1] -in @($Zip, "*$Zip") }
  if (-not $Line) { throw "Somme de contrôle introuvable pour $Zip" }
  $Expected = ($Line -split '\s+')[0].ToLower()
  $Actual = (Get-FileHash (Join-Path $Tmp $Zip) -Algorithm SHA256).Hash.ToLower()
  if ($Expected -ne $Actual) { throw 'Somme de contrôle INVALIDE : fichier corrompu ou modifié.' }

  Expand-Archive -Path (Join-Path $Tmp $Zip) -DestinationPath (Join-Path $Tmp 'x') -Force
  Copy-Item (Join-Path $Tmp 'x\pocketbase.exe') $Exe -Force
  Write-Host "OK : $(& $Exe --version) installé dans pb\."
}
finally {
  Remove-Item -Recurse -Force $Tmp
}
