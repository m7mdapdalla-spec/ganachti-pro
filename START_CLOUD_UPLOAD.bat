@echo off
chcp 65001 >nul
REM Starts a local static server for the cloud first-upload, then opens the app.
cd /d "%~dp0"
start "Ganachti Local Server" /MIN "C:\Users\IT\AppData\Local\Python\bin\python.exe" -m http.server 8765 --bind 127.0.0.1
timeout /t 2 /nobreak >nul
start "" "http://127.0.0.1:8765/ChocolateFactoryPro.html"
echo.
echo ============================================================
echo  Local server is running at http://127.0.0.1:8765
echo  1) Inside the app press:  cloud sync (Google)  - sign in
echo  2) Then press:  Upload to cloud
echo  Close this window when you finish.
echo ============================================================
echo.
pause
