@echo off
setlocal
pushd "%~dp0" || exit /b 1
set "VENV_PY=.venv\Scripts\python.exe"
set "PYTHONHOME="
set "PYTHONPATH="
if not exist "main.py" goto incomplete
if not exist "requirements.txt" goto incomplete
if not exist "sounds\exhaust.wav" goto incomplete
if exist "%VENV_PY%" (
    "%VENV_PY%" -c "import sys; sys.exit(sys.prefix == sys.base_prefix)" >nul 2>&1
    if not errorlevel 1 goto dependencies
)

echo [Skybound] Looking for 64-bit Python 3.10 - 3.14...
set "CHECK=import sys; sys.exit(not (sys.maxsize > 2**32 and (3,10) <= sys.version_info[:2] <= (3,14)))"
python -c "%CHECK%" >nul 2>&1
if not errorlevel 1 (
    python -m venv .venv
    goto verify
)
for %%V in (3.14 3.13 3.12 3.11 3.10) do (
    py -%%V -c "%CHECK%" >nul 2>&1
    if not errorlevel 1 (
        py -%%V -m venv .venv
        goto verify
    )
)
echo Install Python 3.14 x64 from https://www.python.org/downloads/windows/
echo Enable "Add python.exe to PATH", then run Fly.bat again.
goto failed

:verify
if errorlevel 1 goto setup_error
:dependencies
"%VENV_PY%" -c "import panda3d.core, pygame, importlib.metadata as m; from pathlib import Path; inv=[line.split('==') for line in Path('requirements.txt').read_text().splitlines() if line.strip()]; exit(any(m.version(n)!=v for n,v in inv))" >nul 2>&1
if not errorlevel 1 goto play
echo [Skybound] Installing required packages. Internet access is required...
"%VENV_PY%" -m ensurepip --upgrade
if errorlevel 1 goto setup_error
"%VENV_PY%" -m pip install --disable-pip-version-check --only-binary=:all: -r requirements.txt
if errorlevel 1 goto setup_error

:play
echo [Skybound] Starting V0.3.2...
if /i "%~1"=="--test" (
    "%VENV_PY%" preview.py
) else (
    "%VENV_PY%" main.py
)
if errorlevel 1 goto failed
popd
exit /b 0

:incomplete
echo Extract the entire ZIP before running Fly.bat. Keep all files together.
goto failed
:setup_error
echo Setup failed. Check internet access and folder write permissions.
:failed
echo Skybound could not start. See the message above.
popd
pause
exit /b 1
