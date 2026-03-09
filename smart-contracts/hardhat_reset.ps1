# Hardhat Reset Script
# This script stops any running node on port 8545, starts a new node, and deploys contracts.

Write-Host "--- Stopping existing Hardhat Node ---" -ForegroundColor Cyan
# Specifically target processes listening on 8545 that aren't system/idle
$connections = Get-NetTCPConnection -LocalPort 8545 -ErrorAction SilentlyContinue | Where-Object { $_.OwningProcess -gt 0 }
if ($connections) {
    foreach ($conn in $connections) {
        try {
            Stop-Process -Id $conn.OwningProcess -Force -ErrorAction SilentlyContinue
            Write-Host "Stopped process $($conn.OwningProcess) on port 8545."
        } catch {
            # Ignore if already stopped or access denied
        }
    }
}

Write-Host "--- Starting New Hardhat Node (Background) ---" -ForegroundColor Cyan
Start-Process powershell -ArgumentList "npx hardhat node" -WindowStyle Minimized
Start-Sleep -Seconds 5

Write-Host "--- Deploying Smart Contracts ---" -ForegroundColor Cyan
# Script is already in smart-contracts, no need to CD
npx hardhat run scripts/deploy.js --network localhost

Write-Host "--- Reset Complete! Please REFRESH your browser. ---" -ForegroundColor Green
