export interface Product {
  id: number;
  reference: string;
  brand: string;
  category: string;
  height: number;
  width: number;
  depth: number;
  weight: number;
  volume: number;
  can_lay_down: boolean;
  can_tilt_side: boolean;
  can_upside_down: boolean;
  can_stack: boolean;
  max_stack: number;
  is_fragile: boolean;
  observations: string;
}

export interface ProductForm {
  reference: string;
  brand: string;
  category: string;
  height: number | string;
  width: number | string;
  depth: number | string;
  weight: number | string;
  can_lay_down: boolean;
  can_tilt_side: boolean;
  can_upside_down: boolean;
  can_stack: boolean;
  max_stack: number | string;
  is_fragile: boolean;
  observations: string;
}

export interface Vehicle {
  id: number;
  name: string;
  internal_height: number;
  internal_width: number;
  internal_length: number;
  max_weight: number;
  volume: number;
  notes: string;
}

export interface VehicleForm {
  name: string;
  internal_height: number | string;
  internal_width: number | string;
  internal_length: number | string;
  max_weight: number | string;
  notes: string;
}

export interface SimulatorItem {
  product_id: number;
  quantity: number;
}

export interface SimulatorRequest {
  vehicle_id: number;
  items: SimulatorItem[];
}

export interface PackedBox {
  product_id: number;
  reference: string;
  brand: string;
  unit_index: number;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  rotation: string;
  color: string;
}

export interface UnpackedBox {
  product_id: number;
  reference: string;
  brand: string;
  unit_index: number;
}

export interface SimulatorResult {
  vehicle_id: number;
  vehicle_name: string;
  vehicle_volume: number;
  vehicle_max_weight: number;
  vehicle_width: number;
  vehicle_height: number;
  vehicle_depth: number;
  packed: PackedBox[];
  unpacked: UnpackedBox[];
  total_volume_used: number;
  total_volume_free: number;
  occupation_pct: number;
  total_weight: number;
  remaining_weight: number;
  fits: boolean;
}

export interface Vehicle3D {
  width: number;
  height: number;
  depth: number;
}
