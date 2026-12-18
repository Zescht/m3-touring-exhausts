@echo off
rem Double-click to look at the site on this PC (http://127.0.0.1:8000). Close this window to stop.
cd /d "%~dp0"
python -I tools\serve.py --open
pause
