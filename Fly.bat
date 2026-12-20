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
set "INSTALLED="
:find_python
for %%P in ("%LOCALAPPDATA%\Programs\Python\Python314\python.exe" "%LOCALAPPDATA%\Python\pythoncore-3.14-64\python.exe" "%ProgramFiles%\Python314\python.exe") do (
    if exist "%%~P" (
        "%%~P" -c "%CHECK%" >nul 2>&1
        if not errorlevel 1 (
            "%%~P" -m venv .venv
            goto verify
        )
    )
)
for /f "tokens=2,*" %%A in ('reg query "HKCU\Software\Python\PythonCore\3.14\InstallPath" /v ExecutablePath 2^>nul') do (
    if /i "%%A"=="REG_SZ" if exist "%%B" (
        "%%B" -c "%CHECK%" >nul 2>&1
        if not errorlevel 1 (
            "%%B" -m venv .venv
            goto verify
        )
    )
)
for /f "delims=" %%P in ('where.exe python.exe 2^>nul') do (
    if /i not "%%P"=="%LOCALAPPDATA%\Microsoft\WindowsApps\python.exe" (
        "%%P" -c "%CHECK%" >nul 2>&1
        if not errorlevel 1 (
            "%%P" -m venv .venv
            goto verify
        )
    )
)
for %%V in (3.14 3.13 3.12 3.11 3.10) do (
    py.exe -%%V -c "%CHECK%" >nul 2>&1
    if not errorlevel 1 (
        py.exe -%%V -m venv .venv
        goto verify
    )
)
if defined INSTALLED goto restart
where.exe winget.exe >nul 2>&1
if errorlevel 1 goto no_winget
echo [Skybound] Installing Python 3.14 x64 for your Windows account via WinGet.
echo Please review any prompts from Windows or WinGet.
winget.exe install --id Python.Python.3.14 --exact --source winget --scope user --architecture x64
if errorlevel 1 goto install_error
set "INSTALLED=1"
goto find_python

:no_winget
echo WinGet is unavailable. Install or update App Installer in Microsoft Store.
echo https://apps.microsoft.com/detail/9NBLGGH4NNS1
goto failed
:install_error
echo WinGet could not install Python. Check the message above.
echo If Windows blocked a file, keep your security settings enabled.
goto failed
:restart
echo Python was installed but could not be located. Close this window and run Fly.bat again.
goto failed
:verify
if errorlevel 1 goto setup_error
:dependencies
"%VENV_PY%" -c "import panda3d.core, pygame, importlib.metadata as m; from pathlib import Path; inv=[line.split('==') for line in Path('requirements.txt').read_text().splitlines() if line.strip()]; __import__('sys').exit(any(m.version(n)!=v for n,v in inv))" >nul 2>&1
if not errorlevel 1 goto play
echo [Skybound] Installing required packages. Internet access is required...
"%VENV_PY%" -m ensurepip --upgrade
if errorlevel 1 goto setup_error
"%VENV_PY%" -m pip install --disable-pip-version-check --only-binary=:all: -r requirements.txt
if errorlevel 1 goto setup_error

:play
echo [Skybound] Starting V1.0...
if /i "%~1"=="--test" (
    "%VENV_PY%" main.py --self-test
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
