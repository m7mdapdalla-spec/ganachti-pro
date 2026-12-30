@echo off
chcp 65001 >nul
title Ganachti Plus - Launcher
REM ============================================================
REM  Launches Ganachti Plus through a local server (localhost)
REM  so the browser is allowed to read/write your data files.
REM ============================================================

set "PORT=8765"
set "URL=http://localhost:%PORT%/ChocolateFactoryPro.html"

echo Starting the local server...
start "Ganachti Server" /min "C:\Users\IT\AppData\Local\Python\bin\python.exe" "%~dp0tools\local_server.py" %PORT%

echo Waiting for the server to be ready...
timeout /t 3 /nobreak >nul

echo Opening the program...

REM Try Edge in app mode first
where /q msedge.exe
if %ERRORLEVEL%==0 (
  start "" msedge --app="%URL%" --window-size=1400,900
  goto :done
)
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="%URL%" --window-size=1400,900
  goto :done
)

REM Then Chrome in app mode
where /q chrome.exe
if %ERRORLEVEL%==0 (
  start "" chrome --app="%URL%" --window-size=1400,900
  goto :done
)
if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app="%URL%" --window-size=1400,900
  goto :done
)
if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" --app="%URL%" --window-size=1400,900
  goto :done
)

REM Fallback: default browser
start "" "%URL%"

:done
echo.
echo Done. A small server window is running in the background (minimized).
echo Keep it open while you use the program. Close it when finished.
timeout /t 4 /nobreak >nul
exit /b
