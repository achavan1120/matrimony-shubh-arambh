# Start Matrimonial App - Backend + Frontend
# Run from repo root: .\start-app.ps1

$ErrorActionPreference = "Stop"

# Detect JAVA_HOME from IntelliJ JBR if not set
if (-not $env:JAVA_HOME) {
  $jbr = "C:\Program Files\JetBrains\IntelliJ IDEA Community Edition 2024.3.4.1\jbr"
  if (Test-Path -LiteralPath $jbr) { $env:JAVA_HOME = $jbr }
}

# Maven path (IntelliJ bundled)
$mavenBin = "C:\Program Files\JetBrains\IntelliJ IDEA Community Edition 2024.3.4.1\plugins\maven\lib\maven3\bin"
if (Test-Path -LiteralPath $mavenBin) {
  $env:PATH = "$mavenBin;$env:PATH"
}

$backendDir = $PSScriptRoot
$frontendDir = Join-Path $PSScriptRoot "rn_app"

Write-Host "==> Starting backend (Spring Boot) on http://localhost:8080" -ForegroundColor Cyan
$backend = Start-Process powershell.exe -ArgumentList "-NoExit", "-Command", "`$env:JAVA_HOME='$env:JAVA_HOME'; $env:SPRING_PROFILES_ACTIVE='test'; mvn spring-boot:run" -WorkingDirectory $backendDir -PassThru

Write-Host "==> Starting frontend (Expo Web) on http://localhost:19006" -ForegroundColor Cyan
$frontend = Start-Process powershell.exe -ArgumentList "-NoExit", "-Command", "`$env:CI=1; node node_modules/expo/bin/cli start --web --port 19006" -WorkingDirectory $frontendDir -PassThru

Write-Host ""
Write-Host "Both services started." -ForegroundColor Green
Write-Host "  Backend : http://localhost:8080  (Swagger: /swagger-ui.html)" -ForegroundColor Green
Write-Host "  Frontend: http://localhost:19006" -ForegroundColor Green
Write-Host ""
Write-Host "Press Ctrl+C in each window to stop, or run: Stop-Process -Id $($backend.Id), $($frontend.Id)" -ForegroundColor Yellow
