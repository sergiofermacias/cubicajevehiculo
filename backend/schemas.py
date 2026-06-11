from pydantic import BaseModel, validator
from typing import Optional


# ── Products ──────────────────────────────────────────────────────────────────

class ProductBase(BaseModel):
    reference: str
    brand: str
    category: Optional[str] = ""
    height: float
    width: float
    depth: float
    weight: float
    can_lay_down: bool = False
    can_tilt_side: bool = False
    can_upside_down: bool = False
    can_stack: bool = True
    max_stack: int = 1
    is_fragile: bool = False
    observations: Optional[str] = ""


class ProductCreate(ProductBase):
    pass


class ProductUpdate(ProductBase):
    pass


class ProductOut(ProductBase):
    id: int
    volume: float  # computed

    class Config:
        from_attributes = True


# ── Vehicles ──────────────────────────────────────────────────────────────────

class VehicleBase(BaseModel):
    name: str
    internal_height: float
    internal_width: float
    internal_length: float
    max_weight: float
    notes: Optional[str] = ""


class VehicleCreate(VehicleBase):
    pass


class VehicleUpdate(VehicleBase):
    pass


class VehicleOut(VehicleBase):
    id: int
    volume: float  # computed

    class Config:
        from_attributes = True


# ── Simulator ─────────────────────────────────────────────────────────────────

class SimulatorItem(BaseModel):
    product_id: int
    quantity: int


class SimulatorRequest(BaseModel):
    vehicle_id: int
    items: list[SimulatorItem]


class PackedBox(BaseModel):
    product_id: int
    reference: str
    brand: str
    unit_index: int
    x: float
    y: float
    z: float
    w: float  # placed width
    h: float  # placed height
    d: float  # placed depth
    rotation: str  # "WHD" | "HWD" | "HDW" | "DHW" | "DWH" | "WDH"
    color: str


class SimulatorResult(BaseModel):
    vehicle_id: int
    vehicle_name: str
    vehicle_volume: float
    vehicle_max_weight: float
    vehicle_width: float
    vehicle_height: float
    vehicle_depth: float
    packed: list[PackedBox]
    unpacked: list[dict]
    total_volume_used: float
    total_volume_free: float
    occupation_pct: float
    total_weight: float
    remaining_weight: float
    fits: bool
