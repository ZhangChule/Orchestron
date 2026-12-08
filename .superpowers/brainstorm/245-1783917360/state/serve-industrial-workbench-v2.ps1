param(
  [int]$Port = 61704
)

$sessionDir = Split-Path -Parent $PSScriptRoot
$codexHome = if ($env:CODEX_HOME) { $env:CODEX_HOME } else { 'D:\.codex' }
$server = Join-Path $codexHome 'skills\brainstorming\scripts\server.cjs'

if (-not (Test-Path -LiteralPath $server)) {
  throw "Brainstorm preview server was not found: $server"
}

$node = (Get-Command node -ErrorAction Stop).Source
$env:BRAINSTORM_DIR = $sessionDir
$env:BRAINSTORM_HOST = '127.0.0.1'
$env:BRAINSTORM_URL_HOST = 'localhost'
$env:BRAINSTORM_OWNER_PID = '0'
$env:BRAINSTORM_PORT = "$Port"

Write-Host "Industrial Workbench UX v2 is serving at: http://localhost:$Port"
Write-Host 'Keep this terminal open. Press Ctrl+C to stop the preview server.'
& $node $server
