import React, { useEffect, useState } from 'react';
import {
  Play, Plus, Trash2, Download, FileText,
  CheckCircle2, XCircle, AlertTriangle, Package2
} from 'lucide-react';
import toast from 'react-hot-toast';
import { productsApi, vehiclesApi, simulatorApi } from '../services/api';
import { Product, Vehicle, SimulatorResult, SimulatorItem } from '../types';
import { Viewer3D } from '../components/visualization/Viewer3D';

interface ItemRow {
  id: string;
  product_id: number;
  quantity: number;
}

const uid = () => Math.random().toString(36).slice(2);

export const SimulatorPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [vehicleId, setVehicleId] = useState<number | ''>('');
  const [items, setItems] = useState<ItemRow[]>([{ id: uid(), product_id: 0, quantity: 1 }]);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<SimulatorResult | null>(null);
  const [lastReq, setLastReq] = useState<{ vehicle_id: number; items: SimulatorItem[] } | null>(null);

  useEffect(() => {
    Promise.all([productsApi.list(), vehiclesApi.list()])
      .then(([p, v]) => { setProducts(p); setVehicles(v); })
      .catch(() => toast.error('Error al cargar datos'));
  }, []);

  const addItem = () => setItems(prev => [...prev, { id: uid(), product_id: 0, quantity: 1 }]);
  const removeItem = (id: string) => setItems(prev => prev.filter(i => i.id !== id));
  const setItemField = (id: string, field: 'product_id' | 'quantity', val: number) =>
    setItems(prev => prev.map(i => i.id === id ? { ...i, [field]: val } : i));

  const selectedVehicle = vehicles.find(v => v.id === vehicleId);

  const totalVolume = items.reduce((acc, row) => {
    if (!row.product_id) return acc;
    const p = products.find(x => x.id === row.product_id);
    return p ? acc + p.volume * row.quantity : acc;
  }, 0);

  const totalWeight = items.reduce((acc, row) => {
    if (!row.product_id) return acc;
    const p = products.find(x => x.id === row.product_id);
    return p ? acc + p.weight * row.quantity : acc;
  }, 0);

  const handleRun = async () => {
    if (!vehicleId) return toast.error('Selecciona un vehículo');
    const validItems = items.filter(i => i.product_id > 0 && i.quantity > 0);
    if (!validItems.length) return toast.error('Agrega al menos un producto');

    const req = {
      vehicle_id: vehicleId as number,
      items: validItems.map(i => ({ product_id: i.product_id, quantity: i.quantity })),
    };

    setRunning(true);
    setResult(null);
    try {
      const res = await simulatorApi.run(req);
      setResult(res);
      setLastReq(req);
      if (res.fits) {
        toast.success('¡Toda la carga cabe en el vehículo!');
      } else {
        toast.error(`${res.unpacked.length} unidad(es) no pudieron ubicarse`);
      }
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setRunning(false);
    }
  };

  const handleExportPdf = async () => {
    if (!lastReq) return;
    try {
      await simulatorApi.exportPdf(lastReq);
      toast.success('PDF generado');
    } catch {
      toast.error('Error al generar PDF');
    }
  };

  const pctColor = (pct: number) => {
    if (pct < 60) return 'var(--success)';
    if (pct < 85) return 'var(--warning)';
    return 'var(--danger)';
  };

  return (
    <>
      <div className="page-header">
        <h2>Simulador de Carga</h2>
        <p>Selecciona un vehículo y agrega productos para simular la cubicación 3D</p>
      </div>
      <div className="page-body">
        <div style={{ display: 'grid', gridTemplateColumns: '360px 1fr', gap: 20, alignItems: 'start' }}>

          {/* ── Left panel ───────────────────────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Vehicle selector */}
            <div className="card">
              <div className="card-title"><Package2 size={15} /> Vehículo</div>
              <select
                value={vehicleId}
                onChange={e => setVehicleId(e.target.value ? Number(e.target.value) : '')}
              >
                <option value="">— Seleccionar vehículo —</option>
                {vehicles.map(v => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.volume.toFixed(2)} m³ / {v.max_weight.toLocaleString()} kg)
                  </option>
                ))}
              </select>
              {selectedVehicle && (
                <div style={{ marginTop: 10, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                  {[
                    ['Alto', `${selectedVehicle.internal_height} cm`],
                    ['Ancho', `${selectedVehicle.internal_width} cm`],
                    ['Largo', `${selectedVehicle.internal_length} cm`],
                    ['Vol. Total', `${selectedVehicle.volume.toFixed(4)} m³`],
                    ['Peso Máx.', `${selectedVehicle.max_weight.toLocaleString()} kg`],
                  ].map(([l, v]) => (
                    <div key={l} style={{ background: 'var(--bg-2)', borderRadius: 6, padding: '6px 10px' }}>
                      <div style={{ fontSize: '0.68rem', color: 'var(--text-3)' }}>{l}</div>
                      <div style={{ fontSize: '0.85rem', fontFamily: 'var(--mono)', color: 'var(--accent)' }}>{v}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Products */}
            <div className="card">
              <div className="card-title" style={{ justifyContent: 'space-between' }}>
                <span>Productos a cargar</span>
                <button className="btn-secondary btn-sm" onClick={addItem}><Plus size={13} /> Agregar</button>
              </div>
              <div className="sim-items">
                {items.map(row => (
                  <div key={row.id} className="sim-item">
                    <select
                      value={row.product_id || ''}
                      onChange={e => setItemField(row.id, 'product_id', Number(e.target.value))}
                    >
                      <option value="">— Producto —</option>
                      {products.map(p => (
                        <option key={p.id} value={p.id}>{p.reference} – {p.brand}</option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="1"
                      max="200"
                      className="sim-item-qty"
                      value={row.quantity}
                      onChange={e => setItemField(row.id, 'quantity', Math.max(1, Number(e.target.value)))}
                    />
                    <button className="btn-icon btn-danger btn-sm" onClick={() => removeItem(row.id)}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Pre-flight summary */}
              {items.some(i => i.product_id > 0) && (
                <div style={{ marginTop: 12, padding: '10px 12px', background: 'var(--bg-2)', borderRadius: 8, fontSize: '0.8rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span style={{ color: 'var(--text-3)' }}>Volumen total carga</span>
                    <span style={{ fontFamily: 'var(--mono)' }}>{totalVolume.toFixed(4)} m³</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span style={{ color: 'var(--text-3)' }}>Peso total carga</span>
                    <span style={{ fontFamily: 'var(--mono)' }}>{totalWeight.toFixed(1)} kg</span>
                  </div>
                  {selectedVehicle && (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
                        <span style={{ color: 'var(--text-3)' }}>% volumen estimado</span>
                        <span style={{
                          fontFamily: 'var(--mono)',
                          color: pctColor(totalVolume / selectedVehicle.volume * 100)
                        }}>
                          {(totalVolume / selectedVehicle.volume * 100).toFixed(1)}%
                        </span>
                      </div>
                      {totalWeight > selectedVehicle.max_weight && (
                        <p style={{ color: 'var(--danger)', marginTop: 6, fontSize: '0.75rem' }}>
                          ⚠ El peso excede la capacidad del vehículo
                        </p>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            <button
              className="btn-primary"
              style={{ width: '100%', justifyContent: 'center', padding: '11px' }}
              onClick={handleRun}
              disabled={running}
            >
              <Play size={16} /> {running ? 'Calculando…' : 'Ejecutar Simulación'}
            </button>
          </div>

          {/* ── Right panel ──────────────────────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {result ? (
              <>
                {/* Banner */}
                <div className={`result-banner ${result.fits ? 'fits' : 'no-fit'}`}>
                  {result.fits
                    ? <><CheckCircle2 size={20} /> Toda la carga cabe en <strong>{result.vehicle_name}</strong></>
                    : <><XCircle size={20} /> {result.unpacked.length} unidad(es) no pudieron ubicarse en <strong>{result.vehicle_name}</strong></>
                  }
                  <span style={{ marginLeft: 'auto', display: 'flex', gap: 8 }}>
                    <button className="btn-secondary btn-sm" onClick={handleExportPdf}>
                      <FileText size={13} /> PDF
                    </button>
                  </span>
                </div>

                {/* Stats */}
                <div className="stats-grid">
                  <div className="stat-card">
                    <div className="stat-label">Ocupación</div>
                    <div className="stat-value" style={{ color: pctColor(result.occupation_pct) }}>
                      {result.occupation_pct.toFixed(1)}%
                    </div>
                    <div className="progress-bar">
                      <div className="progress-fill" style={{
                        width: `${Math.min(result.occupation_pct, 100)}%`,
                        background: pctColor(result.occupation_pct)
                      }} />
                    </div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Vol. utilizado</div>
                    <div className="stat-value" style={{ fontSize: '1.1rem' }}>{result.total_volume_used.toFixed(4)}</div>
                    <div className="stat-sub">m³ de {result.vehicle_volume.toFixed(4)} m³</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Vol. libre</div>
                    <div className="stat-value" style={{ fontSize: '1.1rem', color: 'var(--success)' }}>
                      {result.total_volume_free.toFixed(4)}
                    </div>
                    <div className="stat-sub">m³ disponibles</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Peso cargado</div>
                    <div className="stat-value" style={{ fontSize: '1.1rem' }}>{result.total_weight.toFixed(1)}</div>
                    <div className="stat-sub">kg de {result.vehicle_max_weight.toLocaleString()} kg</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Peso restante</div>
                    <div className="stat-value" style={{
                      fontSize: '1.1rem',
                      color: result.remaining_weight < 0 ? 'var(--danger)' : 'var(--success)'
                    }}>
                      {result.remaining_weight.toFixed(1)}
                    </div>
                    <div className="stat-sub">kg disponibles</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-label">Unidades ubicadas</div>
                    <div className="stat-value">{result.packed.length}</div>
                    <div className="stat-sub">de {result.packed.length + result.unpacked.length} totales</div>
                  </div>
                </div>

                {/* 3D Viewer */}
                {result.packed.length > 0 && <Viewer3D result={result} />}

                {/* Packed list */}
                {result.packed.length > 0 && (
                  <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    <div className="card-title" style={{ padding: '14px 16px 0' }}>
                      <CheckCircle2 size={14} color="var(--success)" /> Productos ubicados ({result.packed.length})
                    </div>
                    <table className="data-table" style={{ fontSize: '0.78rem' }}>
                      <thead>
                        <tr>
                          <th>Color</th><th>Referencia</th><th>Marca</th><th>Unidad</th>
                          <th>X</th><th>Y</th><th>Z</th><th>W</th><th>H</th><th>D</th><th>Rotación</th>
                        </tr>
                      </thead>
                      <tbody>
                        {result.packed.map((b, i) => (
                          <tr key={i}>
                            <td><div style={{ width: 14, height: 14, borderRadius: 3, background: b.color }} /></td>
                            <td className="mono">{b.reference}</td>
                            <td>{b.brand}</td>
                            <td className="mono">#{b.unit_index + 1}</td>
                            <td className="mono">{b.x.toFixed(1)}</td>
                            <td className="mono">{b.y.toFixed(1)}</td>
                            <td className="mono">{b.z.toFixed(1)}</td>
                            <td className="mono">{b.w.toFixed(1)}</td>
                            <td className="mono">{b.h.toFixed(1)}</td>
                            <td className="mono">{b.d.toFixed(1)}</td>
                            <td><span className="badge badge-info" style={{ fontSize: '0.68rem' }}>{b.rotation}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Unpacked list */}
                {result.unpacked.length > 0 && (
                  <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    <div className="card-title" style={{ padding: '14px 16px 0' }}>
                      <AlertTriangle size={14} color="var(--danger)" /> No ubicados ({result.unpacked.length})
                    </div>
                    <table className="data-table" style={{ fontSize: '0.8rem' }}>
                      <thead>
                        <tr><th>Referencia</th><th>Marca</th><th>Unidad</th></tr>
                      </thead>
                      <tbody>
                        {result.unpacked.map((b, i) => (
                          <tr key={i}>
                            <td className="mono">{b.reference}</td>
                            <td>{b.brand}</td>
                            <td className="mono">#{b.unit_index + 1}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </>
            ) : (
              <div className="card" style={{ minHeight: 400, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div className="empty-state">
                  <Play style={{ width: 48, height: 48 }} />
                  <p>Configura la carga y ejecuta la simulación para ver los resultados aquí</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};
