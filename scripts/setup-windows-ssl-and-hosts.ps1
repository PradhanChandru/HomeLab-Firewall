# Windows Elevation Helper for Local SSL & Hosts Setup
Write-Host "======================================================" -ForegroundColor Cyan
Write-Host " HomeLab Firewall: Installing Root CA & Hosts Entry   " -ForegroundColor Cyan
Write-Host "======================================================" -ForegroundColor Cyan

$rootCA = "$env:LOCALAPPDATA\mkcert\rootCA.pem"
if (Test-Path $rootCA) {
    Write-Host "[1/3] Adding mkcert Root CA to Trusted Root Store..." -ForegroundColor Yellow
    certutil.exe -addstore -f Root $rootCA
} else {
    Write-Host "[WARNING] $rootCA not found. Run mkcert first." -ForegroundColor Red
}

$hostsPath = "$env:windir\System32\drivers\etc\hosts"
$entry = "192.168.56.1 homelab-firewall.local"

Write-Host "[2/3] Checking Windows hosts file ($hostsPath)..." -ForegroundColor Yellow
$content = Get-Content $hostsPath -Raw
if ($content -notmatch "homelab-firewall\.local") {
    Add-Content -Path $hostsPath -Value "`r`n$entry" -Force
    Write-Host "Successfully added '$entry' to hosts file." -ForegroundColor Green
} else {
    Write-Host "Hosts entry for 'homelab-firewall.local' already exists." -ForegroundColor Green
}

Write-Host "[3/3] Flushing Windows DNS Resolver Cache..." -ForegroundColor Yellow
ipconfig /flushdns

Write-Host "======================================================" -ForegroundColor Green
Write-Host " Setup complete! Press any key or wait 5 seconds to exit." -ForegroundColor Green
Write-Host "======================================================" -ForegroundColor Green
Start-Sleep -Seconds 3
