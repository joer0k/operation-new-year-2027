@echo off
cd /d "%~dp0"
python launch.py
if errorlevel 1 py launch.py
pause
