@echo off
title ALPHA GYM - LOCALHOST SERVER
echo ==============================================
echo   ALPHA GYM - STARTING LOCALHOST WEB SERVER   
echo ==============================================
echo.

cd Alpha_gymer

:: Try Node.js npx serve
where node >nul 2>nul
if %ERRORLEVEL% equ 0 (
    echo [FOUND] Node.js is installed.
    echo Launching server on http://localhost:5000 ...
    echo (Press Ctrl+C in this window to stop the server)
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
    echo (Press Ctrl+C in this window to stop the server)
    echo.
    start "" "http://localhost:8000"
    python -m http.server 8000
    goto end
)

echo [WARNING] Neither Node.js nor Python was found on your system PATH.
echo.
echo To run this via localhost:
echo 1. Install Node.js or Python, OR
echo 2. Open index.html directly by double-clicking it inside the Alpha_gymer folder.
echo.
pause

:end
