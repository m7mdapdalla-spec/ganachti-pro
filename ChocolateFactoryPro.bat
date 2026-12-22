@echo off
chcp 65001 >nul
setlocal
set "ROOT=%~dp0"
set "URL=http://127.0.0.1:8765/ChocolateFactoryPro.html"
set "PY=C:\Users\IT\AppData\Local\Python\bin\python.exe"

REM Google sign-in refuses file:// (origin=null). Always open through local HTTP server.
netstat -ano | findstr /R /C:"127.0.0.1:8765 .*LISTENING" >nul
if errorlevel 1 (
  cd /d "%ROOT%"
  start "Ganachti Local Server" /MIN "%PY%" -m http.server 8765 --bind 127.0.0.1
  timeout /t 2 /nobreak >nul
)

where /q msedge.exe
if %ERRORLEVEL%==0 (
  start "" msedge --app="%URL%" --window-size=1400,900
  exit /b
)

where /q chrome.exe
if %ERRORLEVEL%==0 (
  start "" chrome --app="%URL%" --window-size=1400,900
  exit /b
)

if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="%URL%" --window-size=1400,900
  exit /b
)

if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app="%URL%" --window-size=1400,900
  exit /b
)

if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" --app="%URL%" --window-size=1400,900
  exit /b
)

start "" "%URL%"
endlocal
