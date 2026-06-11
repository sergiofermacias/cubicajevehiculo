#!/bin/bash
# Script de inicio del frontend

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

echo "=========================================="
echo "  Cubicación 3D – Frontend (React)"
echo "=========================================="

# Verificar Node.js
if ! command -v node &> /dev/null; then
  echo "ERROR: Node.js no está instalado."
  echo "Instálalo desde: https://nodejs.org/ (versión 18 o superior)"
  exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 16 ]; then
  echo "ERROR: Se requiere Node.js 16 o superior. Versión actual: $(node -v)"
  exit 1
fi

# Instalar dependencias
if [ ! -d "node_modules" ]; then
  echo "→ Instalando dependencias npm..."
  npm install
fi

echo "→ Iniciando servidor en http://localhost:3000"
echo ""
npm start
