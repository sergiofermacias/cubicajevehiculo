import {
  Product, ProductForm, Vehicle, VehicleForm,
  SimulatorRequest, SimulatorResult
} from '../types';

const BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(BASE + path, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || 'Error desconocido');
  }
  if (res.status === 204) return undefined as unknown as T;
  return res.json();
}

// ── Products ──────────────────────────────────────────────────────────────────

export const productsApi = {
  list: () => request<Product[]>('/products/'),

  get: (id: number) => request<Product>(`/products/${id}`),

  create: (data: ProductForm) =>
    request<Product>('/products/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: number, data: ProductForm) =>
    request<Product>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: number) =>
    request<void>(`/products/${id}`, { method: 'DELETE' }),

  importExcel: async (file: File) => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch(BASE + '/products/import/excel', {
      method: 'POST',
      body: form,
    });
    if (!res.ok) throw new Error('Error al importar archivo');
    return res.json();
  },

  exportExcel: () => {
    window.open(BASE + '/products/export/excel', '_blank');
  },
};

// ── Vehicles ──────────────────────────────────────────────────────────────────

export const vehiclesApi = {
  list: () => request<Vehicle[]>('/vehicles/'),

  get: (id: number) => request<Vehicle>(`/vehicles/${id}`),

  create: (data: VehicleForm) =>
    request<Vehicle>('/vehicles/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: number, data: VehicleForm) =>
    request<Vehicle>(`/vehicles/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (id: number) =>
    request<void>(`/vehicles/${id}`, { method: 'DELETE' }),

  exportExcel: () => {
    window.open(BASE + '/vehicles/export/excel', '_blank');
  },
};

// ── Simulator ─────────────────────────────────────────────────────────────────

export const simulatorApi = {
  run: (req: SimulatorRequest) =>
    request<SimulatorResult>('/simulator/run', {
      method: 'POST',
      body: JSON.stringify(req),
    }),

  exportPdf: async (req: SimulatorRequest) => {
    const res = await fetch(BASE + '/simulator/export/pdf', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(req),
    });
    if (!res.ok) throw new Error('Error al generar PDF');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cubicacion.pdf';
    a.click();
    URL.revokeObjectURL(url);
  },
};
