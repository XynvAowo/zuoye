@echo off
REM FAB V10.1 - local HTTP server. Do NOT open index.html with file://.
REM ES modules, GLB loading and browser security rules need an HTTP origin.
setlocal
set PORT=%1
if "%PORT%"=="" set PORT=4173
cd /d "%~dp0"
echo FAB V10.1 -^> http://127.0.0.1:%PORT%/#/start
echo Press Ctrl+C to stop the server.
where python >nul 2>nul
if %ERRORLEVEL%==0 (
  python -m http.server %PORT% --bind 127.0.0.1
) else (
  echo Python 3 is required. Install it or use: py -3 -m http.server %PORT%
)
endlocal
