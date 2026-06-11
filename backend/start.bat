@echo off
echo ==========================================
echo   Cubicacion 3D - Backend (FastAPI)
echo ==========================================
cd /d "%~dp0"

if not exist venv (
    echo Creando entorno virtual Python...
    python -m venv venv
)

call venv\Scripts\activate.bat
echo Instalando dependencias...
pip install -r requirements.txt -q

echo Iniciando servidor en http://localhost:8000
echo Documentacion API: http://localhost:8000/docs
echo.
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
pause
