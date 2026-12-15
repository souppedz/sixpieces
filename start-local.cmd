@echo off
cd /d "%~dp0"
echo Six Pieces - http://127.0.0.1:8080/
echo Press Ctrl+C to stop the server.
python -m http.server 8080 --bind 127.0.0.1
