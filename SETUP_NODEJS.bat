@echo off
:: ====================================================
:: ShopAssist AI — Node.js Setup Helper Script
:: Run this script as Administrator to install Node.js
:: ====================================================

echo.
echo ============================================
echo   ShopAssist AI — Node.js Setup
echo ============================================
echo.
echo Node.js is not found on this machine.
echo.
echo Please install Node.js v20 LTS using ONE of these methods:
echo.
echo Method 1: Download installer (Recommended)
echo   1. Open https://nodejs.org/en/download
echo   2. Download "Windows Installer (.msi) - 64-bit" for v20 LTS
echo   3. Run the installer with default settings
echo   4. Restart your terminal/IDE after installation
echo.
echo Method 2: winget (if available)
echo   winget install OpenJS.NodeJS.LTS
echo.
echo Method 3: nvm-windows
echo   1. Download nvm-setup.exe from https://github.com/coreybutler/nvm-windows/releases
echo   2. Install it, then run:
echo   3. nvm install 20
echo   4. nvm use 20
echo.
echo After installing Node.js, verify with:
echo   node --version  (should show v20.x.x or higher)
echo   npm --version   (should show 9.x.x or higher)
echo.
echo Then run:
echo   cd d:\shopAssist-Ai
echo   npm install
echo   npm install --workspace=server
echo   npm install --workspace=client
echo.
echo ============================================
pause
