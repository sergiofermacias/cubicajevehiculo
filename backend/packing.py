"""
3-D Bin Packing — Extreme Points 3D (geometrically correct).

Referencia: Crainic, Perboli, Tadei (2008)
"Extreme Point-Based Heuristics for Three-Dimensional Bin Packing"

Garantías de este módulo
─────────────────────────
  • Ninguna caja colocada se superpone con otra.
  • Ninguna caja excede los límites del contenedor.
  • occupation_pct ∈ [0, 100] siempre.
  • fits=True  ⟺  len(unpacked)==0.
  • Semántica correcta de can_stack:
      can_stack=False → no se puede colocar NADA ENCIMA de esta referencia.
      NO significa que esta caja no pueda apoyarse sobre otra.

Ejes del contenedor
────────────────────
  X → ancho   (vehicle_width)
  Y → altura  (vehicle_height)  ← gravedad actúa en –Y
  Z → largo   (vehicle_depth)
"""

from __future__ import annotations
from dataclasses import dataclass
from typing import Optional

# ──────────────────────────────────────────────────────────────────────────────
# Tolerancia numérica
# ──────────────────────────────────────────────────────────────────────────────
EPS = 1e-4   # cm — suficiente para dimensiones reales de electrodomésticos


# ══════════════════════════════════════════════════════════════════════════════
# Estructuras de datos
# ══════════════════════════════════════════════════════════════════════════════

@dataclass
class BoxSpec:
    product_id: int
    reference: str
    brand: str
    unit_index: int
    width: float    # cm — dimensión original W
    height: float   # cm — dimensión original H
    depth: float    # cm — dimensión original D
    weight: float   # kg
    can_lay_down: bool      # ¿puede acostarse? (H→Z)
    can_tilt_side: bool     # ¿puede ir de lado? (H→X)
    can_upside_down: bool   # ¿puede invertirse? (boca abajo)
    can_stack: bool         # ¿se puede poner algo ENCIMA de esta referencia?
    max_stack: int          # cuántas unidades de esta ref pueden apilarse verticalmente
    is_fragile: bool


@dataclass
class PlacedBox:
    product_id: int
    reference: str
    brand: str
    unit_index: int
    x: float   # esquina inferior-izquierda-frontal
    y: float
    z: float
    w: float   # dimensión colocada en X
    h: float   # dimensión colocada en Y
    d: float   # dimensión colocada en Z
    rotation: str
    color: str
    can_stack: bool = True   # ¿permite que algo se apoye encima?


# ══════════════════════════════════════════════════════════════════════════════
# Paleta de colores
# ══════════════════════════════════════════════════════════════════════════════

PALETTE = [
    "#E63946", "#2A9D8F", "#E9C46A", "#264653", "#F4A261",
    "#A8DADC", "#457B9D", "#1D3557", "#8338EC", "#FB5607",
    "#FF006E", "#FFBE0B", "#3A86FF", "#06D6A0", "#EF476F",
    "#118AB2", "#073B4C", "#F7B731", "#FC5C65", "#45AAB8",
]


def assign_colors(boxes: list[BoxSpec]) -> dict[int, str]:
    ids = list(dict.fromkeys(b.product_id for b in boxes))
    return {pid: PALETTE[i % len(PALETTE)] for i, pid in enumerate(ids)}


# ══════════════════════════════════════════════════════════════════════════════
# Generador de orientaciones válidas
# ══════════════════════════════════════════════════════════════════════════════

def valid_orientations(box: BoxSpec) -> list[tuple[float, float, float, str]]:
    """
    Devuelve todas las orientaciones físicamente distintas y permitidas
    como (bw, bh, bd, label) donde:
        bw → dimensión colocada a lo largo de X
        bh → dimensión colocada a lo largo de Y (altura)
        bd → dimensión colocada a lo largo de Z
    """
    W, H, D = box.width, box.height, box.depth

    # Todas las permutaciones (W,H,D) con etiqueta
    candidates: list[tuple[float, float, float, str]] = [
        (W, H, D, "WHD"),   # vertical estándar — siempre permitido
        (H, W, D, "HWD"),   # de lado (rota 90° en Z)
        (W, D, H, "WDH"),   # acostado hacia adelante
        (D, H, W, "DHW"),   # rota 90° en Y
        (H, D, W, "HDW"),   # boca abajo
        (D, W, H, "DWH"),   # acostado rotado
    ]

    seen: set[tuple] = set()
    result: list[tuple[float, float, float, str]] = []

    for bw, bh, bd, label in candidates:
        if label != "WHD":
            if label in ("WDH", "DWH") and not box.can_lay_down:
                continue
            if label in ("HWD", "DHW") and not box.can_tilt_side:
                continue
            if label == "HDW" and not box.can_upside_down:
                continue

        key = (round(bw, 4), round(bh, 4), round(bd, 4))
        if key in seen:
            continue
        seen.add(key)
        result.append((bw, bh, bd, label))

    return result


# ══════════════════════════════════════════════════════════════════════════════
# Primitivas geométricas
# ══════════════════════════════════════════════════════════════════════════════

def _overlaps(ax, ay, az, aw, ah, ad,
              bx, by, bz, bw, bh, bd) -> bool:
    """True si dos AABB comparten volumen interior."""
    return (
        ax + aw > bx + EPS and bx + bw > ax + EPS and
        ay + ah > by + EPS and by + bh > ay + EPS and
        az + ad > bz + EPS and bz + bd > az + EPS
    )


def _inside_container(x, y, z, bw, bh, bd, VW, VH, VD) -> bool:
    """True si la caja cabe completamente dentro del contenedor."""
    return (
        x >= -EPS and y >= -EPS and z >= -EPS and
        x + bw <= VW + EPS and
        y + bh <= VH + EPS and
        z + bd <= VD + EPS
    )


# ══════════════════════════════════════════════════════════════════════════════
# Generador de Extreme Points
# ══════════════════════════════════════════════════════════════════════════════

def _extreme_points(placed: list[PlacedBox],
                    VW: float, VH: float, VD: float
                    ) -> list[tuple[float, float, float]]:
    """
    Genera los "extreme points": esquinas candidatas para colocar la
    próxima caja.  El origen (0,0,0) siempre se incluye.

    Por cada caja colocada se proyectan sus tres caras positivas (+X,+Y,+Z)
    hacia las paredes opuestas del contenedor, creando nuevas esquinas.
    """
    pts: set[tuple[float, float, float]] = {(0.0, 0.0, 0.0)}

    for pb in placed:
        # Tres caras que generan nuevos puntos
        new_coords = [
            (pb.x + pb.w, pb.y,        pb.z),
            (pb.x,        pb.y + pb.h, pb.z),
            (pb.x,        pb.y,        pb.z + pb.d),
        ]
        for cx, cy, cz in new_coords:
            if cx <= VW + EPS and cy <= VH + EPS and cz <= VD + EPS:
                pts.add((round(cx, 4), round(cy, 4), round(cz, 4)))

    # Ordenar: primero Y bajo (gravedad), luego X, luego Z
    return sorted(pts, key=lambda p: (round(p[1], 4), round(p[0], 4), round(p[2], 4)))


# ══════════════════════════════════════════════════════════════════════════════
# Consultas sobre cajas colocadas
# ══════════════════════════════════════════════════════════════════════════════

def _is_supported(x: float, y: float, z: float,
                  bw: float, bd: float,
                  placed: list[PlacedBox]) -> bool:
    """
    Una caja que se coloca con su base en y debe estar soportada:
      • y == 0  → apoyada en el suelo del vehículo.
      • y > 0   → debe haber AL MENOS UNA caja colocada cuya cara superior
                  esté exactamente en y  Y  cuyo footprint (XZ) se solape
                  con el footprint de la nueva caja.
    """
    if y < EPS:
        return True  # apoyada en el suelo

    for pb in placed:
        top = pb.y + pb.h
        if abs(top - y) <= EPS:
            # ¿El footprint XZ de pb se solapa con el de la nueva caja?
            if (pb.x + pb.w > x + EPS and x + bw > pb.x + EPS and
                    pb.z + pb.d > z + EPS and z + bd > pb.z + EPS):
                return True
    return False


def _stack_count_above(x: float, y: float, z: float,
                       bw: float, bh: float, bd: float,
                       reference: str,
                       placed: list[PlacedBox]) -> int:
    """
    Cuenta cuántas cajas de la misma referencia hay en la misma columna
    vertical que contendría la nueva caja (footprint XZ solapado).
    Solo cuenta cajas que están POR DEBAJO (y_top <= y_new).
    """
    count = 0
    for pb in placed:
        if pb.reference != reference:
            continue
        # Mismo footprint XZ
        if (pb.x + pb.w > x + EPS and x + bw > pb.x + EPS and
                pb.z + pb.d > z + EPS and z + bd > pb.z + EPS):
            if pb.y + pb.h <= y + EPS:  # está debajo o al mismo nivel
                count += 1
    return count


def _anything_on_top(pb: PlacedBox, placed: list[PlacedBox]) -> bool:
    """
    True si existe alguna caja apoyada directamente sobre pb.
    Usado para validar can_stack=False antes de colocar encima.
    """
    top_y = pb.y + pb.h
    for other in placed:
        if abs(other.y - top_y) <= EPS:
            if (other.x + other.w > pb.x + EPS and pb.x + pb.w > other.x + EPS and
                    other.z + other.d > pb.z + EPS and pb.z + pb.d > other.z + EPS):
                return True
    return False


# ══════════════════════════════════════════════════════════════════════════════
# Motor de empaque principal
# ══════════════════════════════════════════════════════════════════════════════

class BinPacker:

    def __init__(self, VW: float, VH: float, VD: float, max_weight: float):
        self.VW = VW
        self.VH = VH
        self.VD = VD
        self.max_weight = max_weight
        self.placed: list[PlacedBox] = []
        self.total_weight = 0.0

    def pack(self, boxes: list[BoxSpec],
             colors: dict[int, str]) -> tuple[list[PlacedBox], list[BoxSpec]]:
        """
        Empaca todas las cajas.  Retorna (colocadas, no_colocadas).
        Orden: mayor volumen primero; frágiles al final.
        """
        ordered = sorted(
            boxes,
            key=lambda b: (b.is_fragile, -(b.width * b.height * b.depth))
        )
        unpacked: list[BoxSpec] = []
        for box in ordered:
            if not self._place_one(box, colors[box.product_id]):
                unpacked.append(box)
        return self.placed, unpacked

    def _place_one(self, box: BoxSpec, color: str) -> bool:
        """
        Intenta colocar una caja en el mejor Extreme Point disponible.
        Retorna True si se logró colocar.
        """
        orientations = valid_orientations(box)
        if not orientations:
            return False

        # Peso: verificar antes de iterar puntos
        if self.total_weight + box.weight > self.max_weight + EPS:
            return False

        candidates = _extreme_points(self.placed, self.VW, self.VH, self.VD)

        best: Optional[tuple] = None  # (score, x, y, z, bw, bh, bd, label)

        for (px, py, pz) in candidates:
            for bw, bh, bd, label in orientations:

                # 1. ¿Cabe dentro del contenedor?
                if not _inside_container(px, py, pz, bw, bh, bd,
                                         self.VW, self.VH, self.VD):
                    continue

                # 2. ¿Colisiona con alguna caja ya colocada?
                collision = False
                for pb in self.placed:
                    if _overlaps(px, py, pz, bw, bh, bd,
                                 pb.x, pb.y, pb.z, pb.w, pb.h, pb.d):
                        collision = True
                        break
                if collision:
                    continue

                # 3. ¿Está soportada (gravedad)?
                if not _is_supported(px, py, pz, bw, bd, self.placed):
                    continue

                # 4. Restricciones de apilamiento
                if py > EPS:
                    # ─ ¿Las cajas sobre las que descansa permiten apilamiento?
                    for pb in self.placed:
                        top = pb.y + pb.h
                        if abs(top - py) <= EPS:
                            # Esta caja soporta la nueva
                            if (pb.x + pb.w > px + EPS and px + bw > pb.x + EPS and
                                    pb.z + pb.d > pz + EPS and pz + bd > pb.z + EPS):
                                if not pb.can_stack:
                                    collision = True  # reuso bandera
                                    break
                    if collision:
                        continue

                    # ─ ¿Cuántas de esta referencia hay ya en esta columna?
                    stack_below = _stack_count_above(
                        px, py, pz, bw, bh, bd, box.reference, self.placed
                    )
                    if stack_below >= box.max_stack:
                        continue

                # 5. Puntuación: gravedad (Y mínimo) > X mínimo > Z mínimo
                score = (round(py, 4), round(px, 4), round(pz, 4))
                if best is None or score < best[0]:
                    best = (score, px, py, pz, bw, bh, bd, label)

        if best is None:
            return False

        _, x, y, z, bw, bh, bd, label = best
        self.placed.append(PlacedBox(
            product_id=box.product_id,
            reference=box.reference,
            brand=box.brand,
            unit_index=box.unit_index,
            x=x, y=y, z=z,
            w=bw, h=bh, d=bd,
            rotation=label,
            color=color,
            can_stack=box.can_stack,
        ))
        self.total_weight += box.weight
        return True


# ══════════════════════════════════════════════════════════════════════════════
# Auditoría geométrica post-empaque
# ══════════════════════════════════════════════════════════════════════════════

def _audit(placed: list[PlacedBox],
           VW: float, VH: float, VD: float
           ) -> tuple[list[PlacedBox], list[PlacedBox]]:
    """
    Doble verificación independiente: elimina cajas fuera de límites o
    con solapamiento.  Funciona como última línea de defensa.
    """
    valid: list[PlacedBox] = []
    rejected: list[PlacedBox] = []

    for pb in placed:
        # Límites
        if (pb.x < -EPS or pb.y < -EPS or pb.z < -EPS or
                pb.x + pb.w > VW + EPS or
                pb.y + pb.h > VH + EPS or
                pb.z + pb.d > VD + EPS):
            rejected.append(pb)
            continue
        # Solapamiento con ya validadas
        bad = False
        for vb in valid:
            if _overlaps(pb.x, pb.y, pb.z, pb.w, pb.h, pb.d,
                         vb.x, vb.y, vb.z, vb.w, vb.h, vb.d):
                bad = True
                break
        if bad:
            rejected.append(pb)
        else:
            valid.append(pb)

    return valid, rejected


# ══════════════════════════════════════════════════════════════════════════════
# API pública
# ══════════════════════════════════════════════════════════════════════════════

def run_packing(
    vehicle_w: float,
    vehicle_h: float,
    vehicle_d: float,
    max_weight: float,
    items: list[dict],
) -> dict:
    """
    Empaca items en el vehículo.  Retorna dict con resultados.

    Invariantes garantizados:
      - 0 ≤ occupation_pct ≤ 100
      - fits=True  ⟺  unpacked está vacío
      - Ninguna caja colocada se superpone con otra
      - Ninguna caja colocada excede los límites del contenedor
      - can_stack semánticamente correcto:
          can_stack=False → nada puede apilarse ENCIMA de esa referencia,
          pero la caja SÍ puede colocarse sobre el suelo o sobre otra referencia
    """
    boxes: list[BoxSpec] = []
    for item in items:
        p = item["product"]
        for i in range(item["quantity"]):
            boxes.append(BoxSpec(
                product_id=p.id,
                reference=p.reference,
                brand=p.brand,
                unit_index=i,
                width=float(p.width),
                height=float(p.height),
                depth=float(p.depth),
                weight=float(p.weight),
                can_lay_down=bool(p.can_lay_down),
                can_tilt_side=bool(p.can_tilt_side),
                can_upside_down=bool(p.can_upside_down),
                can_stack=bool(p.can_stack),
                max_stack=int(p.max_stack),
                is_fragile=bool(p.is_fragile),
            ))

    if not boxes:
        vvol = vehicle_w * vehicle_h * vehicle_d / 1_000_000
        return {
            "placed": [], "unpacked": [],
            "total_volume_used": 0.0, "total_volume_free": round(vvol, 4),
            "occupation_pct": 0.0, "total_weight": 0.0,
            "remaining_weight": round(max_weight, 2), "fits": True,
        }

    colors = assign_colors(boxes)
    packer = BinPacker(vehicle_w, vehicle_h, vehicle_d, max_weight)
    placed_raw, unpacked = packer.pack(boxes, colors)

    # Auditoría independiente
    valid_placed, audit_rejected = _audit(placed_raw, vehicle_w, vehicle_h, vehicle_d)

    # Cajas rechazadas por auditoría → a la lista de no colocados
    rejected_keys = {(pb.product_id, pb.unit_index) for pb in audit_rejected}
    for b in boxes:
        if (b.product_id, b.unit_index) in rejected_keys:
            # Evitar duplicados
            if not any(u.product_id == b.product_id and u.unit_index == b.unit_index
                       for u in unpacked):
                unpacked.append(b)

    # ── Cálculo de volumen ────────────────────────────────────────────────────
    vehicle_volume = vehicle_w * vehicle_h * vehicle_d / 1_000_000  # m³
    used_raw = sum(b.w * b.h * b.d / 1_000_000 for b in valid_placed)

    # Triple seguro: suma geométrica no puede exceder volumen del contenedor
    used_volume = min(used_raw, vehicle_volume)
    free_volume = max(0.0, vehicle_volume - used_volume)

    occ = (used_volume / vehicle_volume * 100) if vehicle_volume > 0 else 0.0
    occ = max(0.0, min(100.0, occ))   # clamp absoluto

    # ── Peso real colocado ────────────────────────────────────────────────────
    placed_keys = {(pb.product_id, pb.unit_index) for pb in valid_placed}
    weight_placed = sum(
        b.weight for b in boxes
        if (b.product_id, b.unit_index) in placed_keys
    )

    fits = len(unpacked) == 0

    return {
        "placed":             valid_placed,
        "unpacked":           unpacked,
        "total_volume_used":  round(used_volume, 4),
        "total_volume_free":  round(free_volume, 4),
        "occupation_pct":     round(occ, 2),
        "total_weight":       round(weight_placed, 2),
        "remaining_weight":   round(max_weight - weight_placed, 2),
        "fits":               fits,
    }
