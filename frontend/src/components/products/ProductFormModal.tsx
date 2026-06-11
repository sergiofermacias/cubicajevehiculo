import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Toggle } from '../shared/Toggle';
import { Product, ProductForm as PF } from '../../types';

const EMPTY: PF = {
  reference: '', brand: '', category: '',
  height: '', width: '', depth: '', weight: '',
  can_lay_down: false, can_tilt_side: false, can_upside_down: false,
  can_stack: true, max_stack: 1, is_fragile: false, observations: '',
};

const CATEGORIES = [
  '', 'Nevera', 'Lavadora', 'Televisor', 'Estufa', 'Congelador',
  'Aire Acondicionado', 'Secadora', 'Horno', 'Microondas', 'Lavavajillas', 'Otro',
];

interface Props {
  product?: Product | null;
  onSave: (data: PF) => Promise<void>;
  onClose: () => void;
}

export const ProductFormModal: React.FC<Props> = ({ product, onSave, onClose }) => {
  const [form, setForm] = useState<PF>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (product) {
      setForm({
        reference: product.reference,
        brand: product.brand,
        category: product.category,
        height: product.height,
        width: product.width,
        depth: product.depth,
        weight: product.weight,
        can_lay_down: product.can_lay_down,
        can_tilt_side: product.can_tilt_side,
        can_upside_down: product.can_upside_down,
        can_stack: product.can_stack,
        max_stack: product.max_stack,
        is_fragile: product.is_fragile,
        observations: product.observations,
      });
    } else {
      setForm(EMPTY);
    }
  }, [product]);

  const set = (key: keyof PF, val: any) => setForm((f: PF) => ({ ...f, [key]: val }));

  const volume = () => {
    const h = parseFloat(String(form.height));
    const w = parseFloat(String(form.width));
    const d = parseFloat(String(form.depth));
    if (isNaN(h) || isNaN(w) || isNaN(d)) return '—';
    return (h * w * d / 1_000_000).toFixed(6) + ' m³';
  };

  const handleSubmit = async () => {
    if (!form.reference.trim()) return setError('La referencia es obligatoria');
    if (!form.brand.trim()) return setError('La marca es obligatoria');
    const nums = ['height', 'width', 'depth', 'weight'] as const;
    for (const k of nums) {
      if (!form[k] || isNaN(Number(form[k])) || Number(form[k]) <= 0)
        return setError(`"${k}" debe ser un número positivo`);
    }
    setError('');
    setSaving(true);
    try {
      await onSave({
        ...form,
        height: Number(form.height),
        width: Number(form.width),
        depth: Number(form.depth),
        weight: Number(form.weight),
        max_stack: Number(form.max_stack) || 1,
      });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 680 }}>
        <div className="modal-header">
          <h3>{product ? 'Editar Producto' : 'Nuevo Producto'}</h3>
          <button className="btn-icon btn-secondary" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-body">
          <div className="form-grid form-grid-2" style={{ marginBottom: 16 }}>
            <div className="form-group">
              <label className="form-label">Referencia *</label>
              <input value={form.reference} onChange={e => set('reference', e.target.value)} placeholder="REF-001" />
            </div>
            <div className="form-group">
              <label className="form-label">Marca *</label>
              <input value={form.brand} onChange={e => set('brand', e.target.value)} placeholder="Samsung" />
            </div>
            <div className="form-group">
              <label className="form-label">Categoría</label>
              <select value={form.category} onChange={e => set('category', e.target.value)}>
                {CATEGORIES.map(c => <option key={c} value={c}>{c || '— Sin categoría —'}</option>)}
              </select>
            </div>
          </div>

          <p className="form-label" style={{ marginBottom: 8, color: 'var(--text-1)' }}>Dimensiones (cm) y Peso (kg)</p>
          <div className="form-grid form-grid-3" style={{ marginBottom: 4 }}>
            <div className="form-group">
              <label className="form-label">Alto (cm) *</label>
              <input type="number" min="0" step="0.1" value={form.height} onChange={e => set('height', e.target.value)} placeholder="180" />
            </div>
            <div className="form-group">
              <label className="form-label">Ancho (cm) *</label>
              <input type="number" min="0" step="0.1" value={form.width} onChange={e => set('width', e.target.value)} placeholder="70" />
            </div>
            <div className="form-group">
              <label className="form-label">Largo/Prof. (cm) *</label>
              <input type="number" min="0" step="0.1" value={form.depth} onChange={e => set('depth', e.target.value)} placeholder="65" />
            </div>
            <div className="form-group">
              <label className="form-label">Peso (kg) *</label>
              <input type="number" min="0" step="0.1" value={form.weight} onChange={e => set('weight', e.target.value)} placeholder="85" />
            </div>
            <div className="form-group" style={{ gridColumn: 'span 2' }}>
              <label className="form-label">Volumen calculado</label>
              <input value={volume()} readOnly style={{ background: 'var(--bg-3)', cursor: 'default', fontFamily: 'var(--mono)', fontSize: '0.85rem' }} />
            </div>
          </div>

          <p className="form-label" style={{ margin: '16px 0 8px', color: 'var(--text-1)' }}>Restricciones logísticas</p>
          <div className="toggle-grid">
            <Toggle label="¿Puede ir acostado?" checked={form.can_lay_down} onChange={v => set('can_lay_down', v)} />
            <Toggle label="¿Puede ir de lado?" checked={form.can_tilt_side} onChange={v => set('can_tilt_side', v)} />
            <Toggle label="¿Puede ir boca abajo?" checked={form.can_upside_down} onChange={v => set('can_upside_down', v)} />
            <Toggle label="¿Puede apilarse?" checked={form.can_stack} onChange={v => set('can_stack', v)} />
            <Toggle label="Producto frágil" checked={form.is_fragile} onChange={v => set('is_fragile', v)} />
          </div>

          {form.can_stack && (
            <div className="form-group" style={{ marginTop: 12, maxWidth: 200 }}>
              <label className="form-label">Cantidad máx. de apilamiento</label>
              <input type="number" min="1" max="20" value={form.max_stack}
                onChange={e => set('max_stack', e.target.value)} />
            </div>
          )}

          <div className="form-group" style={{ marginTop: 14 }}>
            <label className="form-label">Observaciones logísticas</label>
            <textarea value={form.observations} onChange={e => set('observations', e.target.value)}
              placeholder="Ej: No exponer a humedad, mantener vertical..." />
          </div>

          {error && <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: 8 }}>{error}</p>}
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Guardando…' : (product ? 'Actualizar' : 'Crear Producto')}
          </button>
        </div>
      </div>
    </div>
  );
};
