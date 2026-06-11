from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import io, datetime
from database import get_db
import models, schemas
from packing import run_packing

router = APIRouter()


@router.post("/run", response_model=schemas.SimulatorResult)
def run_simulation(req: schemas.SimulatorRequest, db: Session = Depends(get_db)):
    vehicle = db.query(models.Vehicle).filter(models.Vehicle.id == req.vehicle_id).first()
    if not vehicle:
        raise HTTPException(404, "Vehicle not found")

    items = []
    for item in req.items:
        product = db.query(models.Product).filter(models.Product.id == item.product_id).first()
        if not product:
            raise HTTPException(404, f"Product {item.product_id} not found")
        if item.quantity < 1:
            raise HTTPException(400, "Quantity must be >= 1")
        items.append({"product": product, "quantity": item.quantity})

    result = run_packing(
        vehicle_w=vehicle.internal_width,
        vehicle_h=vehicle.internal_height,
        vehicle_d=vehicle.internal_length,
        max_weight=vehicle.max_weight,
        items=items,
    )

    vehicle_volume = round(
        vehicle.internal_width * vehicle.internal_height * vehicle.internal_length / 1_000_000, 4)

    packed_out = [
        schemas.PackedBox(
            product_id=b.product_id,
            reference=b.reference,
            brand=b.brand,
            unit_index=b.unit_index,
            x=round(b.x, 3), y=round(b.y, 3), z=round(b.z, 3),
            w=round(b.w, 3), h=round(b.h, 3), d=round(b.d, 3),
            rotation=b.rotation,
            color=b.color,
        )
        for b in result["placed"]
    ]

    unpacked_out = [
        {
            "product_id": b.product_id,
            "reference": b.reference,
            "brand": b.brand,
            "unit_index": b.unit_index,
        }
        for b in result["unpacked"]
    ]

    return schemas.SimulatorResult(
        vehicle_id=vehicle.id,
        vehicle_name=vehicle.name,
        vehicle_volume=vehicle_volume,
        vehicle_max_weight=vehicle.max_weight,
        vehicle_width=vehicle.internal_width,
        vehicle_height=vehicle.internal_height,
        vehicle_depth=vehicle.internal_length,
        packed=packed_out,
        unpacked=unpacked_out,
        total_volume_used=result["total_volume_used"],
        total_volume_free=result["total_volume_free"],
        occupation_pct=result["occupation_pct"],
        total_weight=result["total_weight"],
        remaining_weight=result["remaining_weight"],
        fits=result["fits"],
    )


@router.post("/export/pdf")
async def export_pdf(req: schemas.SimulatorRequest, db: Session = Depends(get_db)):
    """Generate a PDF report of the simulation."""
    try:
        from reportlab.lib.pagesizes import A4
        from reportlab.lib import colors
        from reportlab.lib.units import cm
        from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
        from reportlab.lib.styles import getSampleStyleSheet
    except ImportError:
        raise HTTPException(500, "reportlab not installed")

    vehicle = db.query(models.Vehicle).filter(models.Vehicle.id == req.vehicle_id).first()
    if not vehicle:
        raise HTTPException(404, "Vehicle not found")

    items = []
    for item in req.items:
        product = db.query(models.Product).filter(models.Product.id == item.product_id).first()
        if product:
            items.append({"product": product, "quantity": item.quantity})

    result = run_packing(
        vehicle_w=vehicle.internal_width,
        vehicle_h=vehicle.internal_height,
        vehicle_d=vehicle.internal_length,
        max_weight=vehicle.max_weight,
        items=items,
    )

    buf = io.BytesIO()
    doc = SimpleDocTemplate(buf, pagesize=A4, topMargin=2*cm, bottomMargin=2*cm)
    styles = getSampleStyleSheet()
    story = []

    story.append(Paragraph("Reporte de Cubicación", styles["Title"]))
    story.append(Paragraph(f"Vehículo: {vehicle.name}  |  Fecha: {datetime.date.today()}", styles["Normal"]))
    story.append(Spacer(1, 0.5*cm))

    stats = [
        ["Parámetro", "Valor"],
        ["Volumen vehículo", f"{round(vehicle.internal_width * vehicle.internal_height * vehicle.internal_length / 1_000_000, 4)} m³"],
        ["Volumen utilizado", f"{result['total_volume_used']} m³"],
        ["Volumen libre", f"{result['total_volume_free']} m³"],
        ["Ocupación", f"{result['occupation_pct']}%"],
        ["Peso total", f"{result['total_weight']} kg"],
        ["Peso restante", f"{result['remaining_weight']} kg"],
        ["¿Cabe la carga?", "SÍ" if result["fits"] else "NO"],
    ]
    t = Table(stats, colWidths=[8*cm, 8*cm])
    t.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1a1a2e")),
        ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f0f4ff")]),
    ]))
    story.append(t)
    story.append(Spacer(1, 0.5*cm))

    story.append(Paragraph("Productos Ubicados", styles["Heading2"]))
    packed_data = [["Referencia", "Marca", "Unidad", "X", "Y", "Z", "Rotación"]]
    for b in result["placed"]:
        packed_data.append([
            b.reference, b.brand, str(b.unit_index + 1),
            f"{b.x:.1f}", f"{b.y:.1f}", f"{b.z:.1f}", b.rotation,
        ])
    if len(packed_data) > 1:
        pt = Table(packed_data, colWidths=[4*cm, 3.5*cm, 2*cm, 2*cm, 2*cm, 2*cm, 2*cm])
        pt.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#16213e")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ]))
        story.append(pt)

    if result["unpacked"]:
        story.append(Spacer(1, 0.5*cm))
        story.append(Paragraph("Productos No Ubicados", styles["Heading2"]))
        up_data = [["Referencia", "Marca", "Unidad"]]
        for b in result["unpacked"]:
            up_data.append([b.reference, b.brand, str(b.unit_index + 1)])
        ut = Table(up_data, colWidths=[6*cm, 6*cm, 4*cm])
        ut.setStyle(TableStyle([
            ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#c0392b")),
            ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
            ("FONTSIZE", (0, 0), (-1, -1), 8),
            ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ]))
        story.append(ut)

    doc.build(story)
    buf.seek(0)
    return StreamingResponse(buf, media_type="application/pdf",
                             headers={"Content-Disposition": "attachment; filename=cubicacion.pdf"})
