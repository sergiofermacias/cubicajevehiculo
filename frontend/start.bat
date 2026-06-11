@echo off
echo ==========================================
echo   Cubicacion 3D - Frontend (React)
echo ==========================================
cd /d "%~dp0"

if not exist node_modules (
    echo Instalando dependencias npm...
    npm install
)

echo Iniciando servidor en http://localhost:3000
echo.
npm start
pause
