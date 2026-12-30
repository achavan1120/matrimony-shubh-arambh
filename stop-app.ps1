# Stop Matrimonial App - Backend + Frontend
Get-Process -Name "java" -ErrorAction SilentlyContinue | Where-Object { $_.Modules.ModuleName -contains "spring-boot" -or $_.CommandLine -like "*spring-boot:run*" } | Stop-Process -Force -ErrorAction SilentlyContinue
Get-Process -Name "node" -ErrorAction SilentlyContinue | Where-Object { $_.CommandLine -like "*expo*" -or $_.CommandLine -like "*metro*" } | Stop-Process -Force -ErrorAction SilentlyContinue
Write-Host "Stopped backend and frontend processes." -ForegroundColor Green
