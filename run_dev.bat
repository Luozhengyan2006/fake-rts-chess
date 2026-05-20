@echo off
REM One-click dev server for Windows (CMD)
REM Ensures Node/npm paths are present in this session, installs deps, and starts dev server.

SETLOCAL
set PATH=C:\Program Files\nodejs;C:\Users\%USERNAME%\AppData\Roaming\npm;%PATH%
powershell -ExecutionPolicy Bypass -File "%~dp0run_dev.ps1"

ENDLOCAL
