@echo off
REM Launches Ganachti Plus Payroll System in Edge's App Mode
setlocal
set HTML="%~dp0GanachtiPlus.html"

where /q msedge.exe
if %ERRORLEVEL%==0 (
  start "" msedge --app="file:///%~dp0GanachtiPlus.html" --window-size=1400,900
  exit /b
)

where /q chrome.exe
if %ERRORLEVEL%==0 (
  start "" chrome --app="file:///%~dp0GanachtiPlus.html" --window-size=1400,900
  exit /b
)

if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="file:///%~dp0GanachtiPlus.html" --window-size=1400,900
  exit /b
)

if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" --app="file:///%~dp0GanachtiPlus.html" --window-size=1400,900
  exit /b
)

if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" (
  start "" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" --app="file:///%~dp0GanachtiPlus.html" --window-size=1400,900
  exit /b
)

start "" "%~dp0GanachtiPlus.html"
endlocal
