@echo off
chcp 65001 >nul
cd /d "D:\Factory_Data"
:loop
netstat -ano | findstr /R /C:"127.0.0.1:8765 .*LISTENING" >nul
if errorlevel 1 (
  start "Ganachti Local Server" /MIN "C:\Users\IT\AppData\Local\Python\bin\python.exe" -m http.server 8765 --bind 127.0.0.1
)
timeout /t 20 /nobreak >nul
goto loop
