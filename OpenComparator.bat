@echo off
chcp 65001 > nul
cd /d "%~dp0"
where /q msedge.exe
if %ERRORLEVEL%==0 (
  start "" msedge --app="file:///%~dp0RecipesComparator.html" --window-size=1400,900
  exit /b
)
where /q chrome.exe
if %ERRORLEVEL%==0 (
  start "" chrome --app="file:///%~dp0RecipesComparator.html" --window-size=1400,900
  exit /b
)
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" (
  start "" "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" --app="file:///%~dp0RecipesComparator.html" --window-size=1400,900
  exit /b
)
start "" "%~dp0RecipesComparator.html"
