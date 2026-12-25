$ErrorActionPreference = "Stop"
Push-Location $PSScriptRoot
try {
    New-Item -ItemType Directory -Force bin | Out-Null
    $archive = npm.cmd pack --ignore-scripts --silent --pack-destination bin
    if ($LASTEXITCODE -ne 0) { throw "npm pack failed" }
    npm.cmd install --global --engine-strict --ignore-scripts --no-audit --no-fund "./bin/$archive"
    if ($LASTEXITCODE -ne 0) { throw "npm install failed" }
    Write-Output "Installed. Run dbuilder demo"
} finally {
    Pop-Location
}
