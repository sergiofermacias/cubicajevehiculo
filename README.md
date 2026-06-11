# 📦 Cubicación 3D – Sistema de Logística de Electrodomésticos

Sistema profesional de cubicación y simulación de carga con visualización 3D interactiva. Utiliza el algoritmo **3D Bin Packing** para optimizar la distribución de electrodomésticos en vehículos de transporte.

---

## 🏗️ Tecnologías

| Capa | Tecnología |
|------|-----------|
| Frontend | React 18 + TypeScript + Three.js |
| Backend | Python 3.10+ + FastAPI |
| Base de Datos | SQLite (archivo local) |
| 3D Rendering | Three.js + OrbitControls |
| Reportes | openpyxl (Excel) + ReportLab (PDF) |

---

## 📁 Estructura del Proyecto

```
cubicacion/
├── backend/
│   ├── main.py              # Aplicación FastAPI principal
│   ├── database.py          # Configuración SQLAlchemy + SQLite
│   ├── models.py            # Modelos de base de datos
│   ├── schemas.py           # Esquemas Pydantic (validación)
│   ├── packing.py           # Algoritmo 3D Bin Packing
│   ├── requirements.txt     # Dependencias Python
│   ├── start.sh             # Script inicio Linux/Mac
│   ├── start.bat            # Script inicio Windows
│   └── routers/
│       ├── products.py      # CRUD productos + import/export Excel
│       ├── vehicles.py      # CRUD vehículos + export Excel
│       └── simulator.py     # Simulación + export PDF
│
├── frontend/
│   ├── package.json
│   ├── tsconfig.json
│   ├── start.sh             # Script inicio Linux/Mac
│   ├── start.bat            # Script inicio Windows
│   ├── public/
│   │   └── index.html
│   └── src/
│       ├── index.tsx        # Punto de entrada React
│       ├── App.tsx          # App principal + navegación
│       ├── index.css        # Estilos globales (tema oscuro)
│       ├── types/
│       │   └── index.ts     # Tipos TypeScript
│       ├── services/
│       │   └── api.ts       # Cliente HTTP para la API
│       ├── pages/
│       │   ├── DashboardPage.tsx
│       │   ├── ProductsPage.tsx
│       │   ├── VehiclesPage.tsx
│       │   └── SimulatorPage.tsx
│       └── components/
│           ├── products/
│           │   └── ProductFormModal.tsx
│           ├── vehicles/
│           │   └── VehicleFormModal.tsx
│           ├── visualization/
│           │   └── Viewer3D.tsx   # Vista 3D Three.js
│           └── shared/
│               ├── Toggle.tsx
│               └── ConfirmDialog.tsx
│
└── README.md
```

---

## ⚙️ Requisitos del Sistema

### Backend
- **Python** 3.10 o superior
- `pip` instalado

### Frontend
- **Node.js** 18 o superior (recomendado LTS)
- `npm` instalado

---

## 🚀 Instalación y Ejecución

> **Necesitas dos terminales abiertas** — una para el backend y otra para el frontend.

---

### Terminal 1 – Backend (FastAPI)

#### Linux / macOS
```bash
cd cubicacion/backend
chmod +x start.sh
./start.sh
```

#### Windows
```cmd
cd cubicacion\backend
start.bat
```

#### Manual (cualquier sistema)
```bash
cd cubicacion/backend
python -m venv venv

# Linux/Mac:
source venv/bin/activate
# Windows:
venv\Scripts\activate

pip install -r requirements.txt
uvicorn main:app --host 0.0.0.0 --port 8000 --reload
```

✅ El backend queda disponible en: **http://localhost:8000**  
📖 Documentación automática de la API: **http://localhost:8000/docs**

---

### Terminal 2 – Frontend (React)

#### Linux / macOS
```bash
cd cubicacion/frontend
chmod +x start.sh
./start.sh
```

#### Windows
```cmd
cd cubicacion\frontend
start.bat
```

#### Manual (cualquier sistema)
```bash
cd cubicacion/frontend
npm install
npm start
```

✅ La aplicación queda disponible en: **http://localhost:3000**

---

## 📦 Dependencias Python

```
fastapi==0.111.0
uvicorn[standard]==0.30.1
sqlalchemy==2.0.30
pydantic==2.7.1
openpyxl==3.1.2
reportlab==4.2.0
python-multipart==0.0.9
```

## 📦 Dependencias Node.js

```
react 18.3
typescript 5.4
three.js 0.164
lucide-react 0.383
react-hot-toast 2.4
xlsx 0.18
```

---

## 🎯 Funcionalidades

### Gestión de Productos
- ✅ Crear, editar y eliminar productos
- ✅ Campos: referencia, marca, categoría, dimensiones (cm), peso (kg)
- ✅ Volumen calculado automáticamente en m³
- ✅ Restricciones: acostado, de lado, boca abajo, apilable, cantidad máx. apilamiento, frágil
- ✅ Observaciones logísticas
- ✅ Importar desde Excel (.xlsx)
- ✅ Exportar a Excel

### Gestión de Vehículos
- ✅ Crear, editar y eliminar vehículos
- ✅ Campos: nombre, alto/ancho/largo interno (cm), peso máximo (kg)
- ✅ Volumen total calculado automáticamente en m³
- ✅ Exportar a Excel

### Simulador de Carga
- ✅ Selección de vehículo
- ✅ Lista de productos con cantidades
- ✅ Algoritmo 3D Bin Packing con respeto de todas las restricciones
- ✅ Vista previa de volumen y peso antes de simular
- ✅ Resultados: ocupación %, volumen libre, peso restante
- ✅ Lista de productos ubicados con posición y rotación exacta
- ✅ Lista de productos que no pudieron ubicarse
- ✅ Exportar reporte PDF completo

### Visualización 3D
- ✅ Renderizado Three.js en tiempo real
- ✅ Vehículo representado con wireframe y caras transparentes
- ✅ Cada producto: caja coloreada con su color único por referencia
- ✅ Posición y rotación exacta según algoritmo
- ✅ Leyenda de colores por producto
- ✅ Controles de cámara: rotar (arrastrar), zoom (scroll), desplazar (click derecho)
- ✅ Vistas predefinidas: Perspectiva 3D, Frente, Lateral, Superior

---

## 🧠 Algoritmo 3D Bin Packing

El algoritmo implementado en `backend/packing.py` usa el enfoque **Guillotine Space Decomposition**:

1. **Inicializa** con un espacio libre = dimensiones internas del vehículo
2. **Ordena** los productos: primero por mayor volumen, frágiles al final
3. **Para cada caja**, genera todas las orientaciones permitidas según sus restricciones
4. **Busca** el espacio disponible más pequeño que la contenga
5. Al ubicar una caja, **divide** el espacio restante en 3 subespacios (eje X, Y, Z)
6. **Respeta** límites de apilamiento por columna de producto
7. Los productos que no caben se devuelven como `unpacked`

---

## 🔌 API Endpoints Principales

```
GET    /api/products/              → Lista todos los productos
POST   /api/products/              → Crear producto
PUT    /api/products/{id}          → Actualizar producto
DELETE /api/products/{id}          → Eliminar producto
POST   /api/products/import/excel  → Importar desde Excel
GET    /api/products/export/excel  → Exportar a Excel

GET    /api/vehicles/              → Lista vehículos
POST   /api/vehicles/              → Crear vehículo
PUT    /api/vehicles/{id}          → Actualizar vehículo
DELETE /api/vehicles/{id}          → Eliminar vehículo
GET    /api/vehicles/export/excel  → Exportar a Excel

POST   /api/simulator/run          → Ejecutar simulación
POST   /api/simulator/export/pdf   → Generar PDF del resultado
```

---

## 🗂️ Formato Excel para Importación

La primera fila debe contener estos encabezados:

| referencia | marca | categoria | alto | ancho | largo | peso | acostado | de_lado | boca_abajo | apilable | max_apilamiento | fragil | observaciones |
|-----------|-------|-----------|------|-------|-------|------|----------|---------|------------|----------|-----------------|--------|---------------|
| SAM-RF-001 | Samsung | Nevera | 180 | 70 | 65 | 85 | No | No | No | No | 1 | No | Mantener vertical |

---

## 🛠️ Solución de Problemas

**Puerto 8000 en uso:**
```bash
# Linux/Mac
lsof -ti:8000 | xargs kill -9
# Windows
netstat -ano | findstr :8000
taskkill /PID <PID> /F
```

**Puerto 3000 en uso:**
```bash
# Cambiar puerto del frontend
PORT=3001 npm start
```

**Error de CORS:**
El proxy en `package.json` redirige `/api` a `http://localhost:8000`. Asegúrate de que el backend esté corriendo antes de iniciar el frontend.

**Base de datos corrupta:**
```bash
cd backend
rm cubicacion.db
# La base de datos se recrea sola al reiniciar el servidor
```

---

## 📄 Licencia

Proyecto de uso interno para logística y despacho de electrodomésticos.
