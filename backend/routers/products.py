from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from typing import List
import io, openpyxl
from database import get_db
import models, schemas

router = APIRouter()


def _product_out(p: models.Product) -> schemas.ProductOut:
    vol = round(p.height * p.width * p.depth / 1_000_000, 6)
    return schemas.ProductOut(
        id=p.id, reference=p.reference, brand=p.brand, category=p.category or "",
        height=p.height, width=p.width, depth=p.depth, weight=p.weight, volume=vol,
        can_lay_down=p.can_lay_down, can_tilt_side=p.can_tilt_side,
        can_upside_down=p.can_upside_down, can_stack=p.can_stack,
        max_stack=p.max_stack, is_fragile=p.is_fragile,
        observations=p.observations or "",
    )


@router.get("/", response_model=List[schemas.ProductOut])
def list_products(db: Session = Depends(get_db)):
    return [_product_out(p) for p in db.query(models.Product).all()]


@router.get("/{product_id}", response_model=schemas.ProductOut)
def get_product(product_id: int, db: Session = Depends(get_db)):
    p = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not p:
        raise HTTPException(404, "Product not found")
    return _product_out(p)


@router.post("/", response_model=schemas.ProductOut, status_code=201)
def create_product(data: schemas.ProductCreate, db: Session = Depends(get_db)):
    existing = db.query(models.Product).filter(
        models.Product.reference == data.reference).first()
    if existing:
        raise HTTPException(400, f"Reference '{data.reference}' already exists")
    p = models.Product(**data.dict())
    db.add(p)
    db.commit()
    db.refresh(p)
    return _product_out(p)


@router.put("/{product_id}", response_model=schemas.ProductOut)
def update_product(product_id: int, data: schemas.ProductUpdate,
                   db: Session = Depends(get_db)):
    p = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not p:
        raise HTTPException(404, "Product not found")
    for k, v in data.dict().items():
        setattr(p, k, v)
    db.commit()
    db.refresh(p)
    return _product_out(p)


@router.delete("/{product_id}", status_code=204)
def delete_product(product_id: int, db: Session = Depends(get_db)):
    p = db.query(models.Product).filter(models.Product.id == product_id).first()
    if not p:
        raise HTTPException(404, "Product not found")
    db.delete(p)
    db.commit()


# ── Excel import ───────────────────────────────────────────────────────────────

@router.post("/import/excel")
async def import_excel(file: UploadFile = File(...), db: Session = Depends(get_db)):
    content = await file.read()
    wb = openpyxl.load_workbook(io.BytesIO(content))
    ws = wb.active
    created, updated, errors = 0, 0, []
    headers = [str(c.value).strip().lower() if c.value else "" for c in next(ws.iter_rows(min_row=1, max_row=1))]

    for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
        if not any(row):
            continue
        try:
            def col(name):
                if name not in headers:
                    return None
                return row[headers.index(name)]

            ref = str(col("referencia") or col("reference") or "").strip()
            if not ref:
                errors.append(f"Row {row_idx}: missing reference")
                continue

            def safe_float(v):
                try: return float(v)
                except: return 0.0

            def safe_bool(v):
                if v is None: return False
                return str(v).strip().lower() in ("si", "sí", "yes", "true", "1")

            d = dict(
                reference=ref,
                brand=str(col("marca") or col("brand") or ""),
                category=str(col("categoria") or col("category") or ""),
                height=safe_float(col("alto") or col("height")),
                width=safe_float(col("ancho") or col("width")),
                depth=safe_float(col("largo") or col("profundidad") or col("depth")),
                weight=safe_float(col("peso") or col("weight")),
                can_lay_down=safe_bool(col("acostado") or col("can_lay_down")),
                can_tilt_side=safe_bool(col("de_lado") or col("can_tilt_side")),
                can_upside_down=safe_bool(col("boca_abajo") or col("can_upside_down")),
                can_stack=safe_bool(col("apilable") or col("can_stack")),
                max_stack=int(safe_float(col("max_apilamiento") or col("max_stack") or 1)),
                is_fragile=safe_bool(col("fragil") or col("is_fragile")),
                observations=str(col("observaciones") or col("observations") or ""),
            )

            existing = db.query(models.Product).filter(
                models.Product.reference == ref).first()
            if existing:
                for k, v in d.items():
                    setattr(existing, k, v)
                updated += 1
            else:
                db.add(models.Product(**d))
                created += 1
        except Exception as e:
            errors.append(f"Row {row_idx}: {str(e)}")

    db.commit()
    return {"created": created, "updated": updated, "errors": errors}


# ── Excel export ───────────────────────────────────────────────────────────────

@router.get("/export/excel")
def export_excel(db: Session = Depends(get_db)):
    products = db.query(models.Product).all()
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Productos"
    headers = ["ID", "Referencia", "Marca", "Categoria", "Alto(cm)", "Ancho(cm)",
               "Largo(cm)", "Peso(kg)", "Volumen(m3)", "Acostado", "De Lado",
               "Boca Abajo", "Apilable", "Max Apilamiento", "Fragil", "Observaciones"]
    ws.append(headers)
    for p in products:
        vol = round(p.height * p.width * p.depth / 1_000_000, 6)
        ws.append([
            p.id, p.reference, p.brand, p.category or "",
            p.height, p.width, p.depth, p.weight, vol,
            "Sí" if p.can_lay_down else "No",
            "Sí" if p.can_tilt_side else "No",
            "Sí" if p.can_upside_down else "No",
            "Sí" if p.can_stack else "No",
            p.max_stack,
            "Sí" if p.is_fragile else "No",
            p.observations or "",
        ])
    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return StreamingResponse(buf, media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                             headers={"Content-Disposition": "attachment; filename=productos.xlsx"})
