@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Starting Dilan Gold Gallery Website on http://localhost:8099 ...
start "" "http://localhost:8099/"
python -m http.server 8099 --bind 127.0.0.1
