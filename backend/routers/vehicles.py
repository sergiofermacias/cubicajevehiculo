from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List
import io, openpyxl
from database import get_db
import models, schemas

router = APIRouter()


def _vehicle_out(v: models.Vehicle) -> schemas.VehicleOut:
    vol = round(v.internal_height * v.internal_width * v.internal_length / 1_000_000, 4)
    return schemas.VehicleOut(
        id=v.id, name=v.name,
        internal_height=v.internal_height,
        internal_width=v.internal_width,
        internal_length=v.internal_length,
        max_weight=v.max_weight,
        notes=v.notes or "",
        volume=vol,
    )


@router.get("/", response_model=List[schemas.VehicleOut])
def list_vehicles(db: Session = Depends(get_db)):
    return [_vehicle_out(v) for v in db.query(models.Vehicle).all()]


@router.get("/{vehicle_id}", response_model=schemas.VehicleOut)
def get_vehicle(vehicle_id: int, db: Session = Depends(get_db)):
    v = db.query(models.Vehicle).filter(models.Vehicle.id == vehicle_id).first()
    if not v:
        raise HTTPException(404, "Vehicle not found")
    return _vehicle_out(v)


@router.post("/", response_model=schemas.VehicleOut, status_code=201)
def create_vehicle(data: schemas.VehicleCreate, db: Session = Depends(get_db)):
    existing = db.query(models.Vehicle).filter(models.Vehicle.name == data.name).first()
    if existing:
        raise HTTPException(400, f"Vehicle '{data.name}' already exists")
    v = models.Vehicle(**data.dict())
    db.add(v)
    db.commit()
    db.refresh(v)
    return _vehicle_out(v)


@router.put("/{vehicle_id}", response_model=schemas.VehicleOut)
def update_vehicle(vehicle_id: int, data: schemas.VehicleUpdate,
                   db: Session = Depends(get_db)):
    v = db.query(models.Vehicle).filter(models.Vehicle.id == vehicle_id).first()
    if not v:
        raise HTTPException(404, "Vehicle not found")
    for k, val in data.dict().items():
        setattr(v, k, val)
    db.commit()
    db.refresh(v)
    return _vehicle_out(v)


@router.delete("/{vehicle_id}", status_code=204)
def delete_vehicle(vehicle_id: int, db: Session = Depends(get_db)):
    v = db.query(models.Vehicle).filter(models.Vehicle.id == vehicle_id).first()
    if not v:
        raise HTTPException(404, "Vehicle not found")
    db.delete(v)
    db.commit()


@router.get("/export/excel")
def export_excel(db: Session = Depends(get_db)):
    vehicles = db.query(models.Vehicle).all()
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Vehículos"
    ws.append(["ID", "Nombre", "Alto(cm)", "Ancho(cm)", "Largo(cm)",
               "Peso Máx(kg)", "Volumen(m3)", "Notas"])
    for v in vehicles:
        vol = round(v.internal_height * v.internal_width * v.internal_length / 1_000_000, 4)
        ws.append([v.id, v.name, v.internal_height, v.internal_width,
                   v.internal_length, v.max_weight, vol, v.notes or ""])
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return StreamingResponse(buf,
                             media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                             headers={"Content-Disposition": "attachment; filename=vehiculos.xlsx"})
