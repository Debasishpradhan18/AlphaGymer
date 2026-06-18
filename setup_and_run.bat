@echo off
title ALPHA GYM - SETUP AND RUN
echo ==============================================
echo   ALPHA GYM - SETTING UP LOCAL ASSETS
echo ==============================================
echo.

:: 1. Create frames and assets directories if they don't exist
if not exist "Alpha_gymer\Frames" (
    echo Creating Frames directory...
    mkdir "Alpha_gymer\Frames"
)
if not exist "Alpha_gymer\assets" (
    echo Creating assets directory...
    mkdir "Alpha_gymer\assets"
)

:: 2. Copy the walk frames from Downloads to project directory
echo Copying walking frames from Downloads folder...
robocopy "C:\Users\Debasish Pradhan\Downloads\ezgif-2e855f75fe0d8156-jpg" "Alpha_gymer\Frames" /E /NJH /NJS /NDL /NFL

:: 3. Copy the texture assets from alpha-fitness folder
echo Copying texture assets from alpha-fitness...
robocopy "C:\Users\Debasish Pradhan\Downloads\alpha-fitness\src\assets\images" "Alpha_gymer\assets" /E /NJH /NJS /NDL /NFL

echo.
echo ==============================================
echo   ALPHA GYM - STARTING LOCALHOST SERVER
echo ==============================================
echo.

cd Alpha_gymer

:: Try Node.js npx serve
where node >nul 2>nul
if %ERRORLEVEL% equ 0 (
    echo [FOUND] Node.js is installed.
    echo Launching server on http://localhost:5000 ...
    echo (Keep this window open. Press Ctrl+C to stop)
    echo.
    start "" "http://localhost:5000"
    npx -y serve -l 5000
    goto end
)

:: Try Python server
where python >nul 2>nul
if %ERRORLEVEL% equ 0 (
    echo [FOUND] Python is installed.
    echo Launching server on http://localhost:8000 ...
    echo (Keep this window open. Press Ctrl+C to stop)
    echo.
    start "" "http://localhost:8000"
    python -m http.server 8000
    goto end
)

echo [WARNING] Neither Node.js nor Python was found on your system PATH.
echo.
echo Please run the server manually, or open index.html directly by double-clicking it inside the Alpha_gymer folder.
echo.
pause

:end
