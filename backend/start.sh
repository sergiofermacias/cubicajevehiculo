#!/bin/bash
# Script de inicio del backend

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "=========================================="
echo "  Cubicación 3D – Backend (FastAPI)"
echo "=========================================="

# Crear entorno virtual si no existe
if [ ! -d "venv" ]; then
  echo "→ Creando entorno virtual Python..."
  python3 -m venv venv
fi

# Activar entorno virtual
source venv/bin/activate

# Instalar dependencias
echo "→ Instalando dependencias..."
pip install -r requirements.txt -q

echo "→ Iniciando servidor en http://localhost:8000"
echo "   Documentación API: http://localhost:8000/docs"
echo ""
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
