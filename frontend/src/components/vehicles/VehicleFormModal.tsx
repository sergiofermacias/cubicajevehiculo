import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';
import { Vehicle, VehicleForm as VF } from '../../types';

const EMPTY: VF = {
  name: '', internal_height: '', internal_width: '', internal_length: '',
  max_weight: '', notes: '',
};

interface Props {
  vehicle?: Vehicle | null;
  onSave: (data: VF) => Promise<void>;
  onClose: () => void;
}

export const VehicleFormModal: React.FC<Props> = ({ vehicle, onSave, onClose }) => {
  const [form, setForm] = useState<VF>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (vehicle) {
      setForm({
        name: vehicle.name,
        internal_height: vehicle.internal_height,
        internal_width: vehicle.internal_width,
        internal_length: vehicle.internal_length,
        max_weight: vehicle.max_weight,
        notes: vehicle.notes,
      });
    } else {
      setForm(EMPTY);
    }
  }, [vehicle]);

  const set = (k: keyof VF, v: any) => setForm((f: VF) => ({ ...f, [k]: v }));

  const volume = () => {
    const h = parseFloat(String(form.internal_height));
    const w = parseFloat(String(form.internal_width));
    const l = parseFloat(String(form.internal_length));
    if (isNaN(h) || isNaN(w) || isNaN(l)) return '—';
    return (h * w * l / 1_000_000).toFixed(4) + ' m³';
  };

  const handleSubmit = async () => {
    if (!form.name.trim()) return setError('El nombre es obligatorio');
    const nums = ['internal_height', 'internal_width', 'internal_length', 'max_weight'] as const;
    for (const k of nums) {
      if (!form[k] || isNaN(Number(form[k])) || Number(form[k]) <= 0)
        return setError(`"${k}" debe ser un número positivo`);
    }
    setError('');
    setSaving(true);
    try {
      await onSave({
        ...form,
        internal_height: Number(form.internal_height),
        internal_width: Number(form.internal_width),
        internal_length: Number(form.internal_length),
        max_weight: Number(form.max_weight),
      });
    } catch (e: any) {
      setError(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="modal-overlay">
      <div className="modal" style={{ maxWidth: 560 }}>
        <div className="modal-header">
          <h3>{vehicle ? 'Editar Vehículo' : 'Nuevo Vehículo'}</h3>
          <button className="btn-icon btn-secondary" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-body">
          <div className="form-grid" style={{ marginBottom: 16 }}>
            <div className="form-group">
              <label className="form-label">Nombre del vehículo *</label>
              <input value={form.name} onChange={e => set('name', e.target.value)}
                placeholder="Camión 12T, Furgón pequeño…" />
            </div>
          </div>

          <p className="form-label" style={{ marginBottom: 8, color: 'var(--text-1)' }}>Dimensiones internas (cm)</p>
          <div className="form-grid form-grid-3" style={{ marginBottom: 16 }}>
            <div className="form-group">
              <label className="form-label">Alto interno (cm) *</label>
              <input type="number" min="0" step="1" value={form.internal_height}
                onChange={e => set('internal_height', e.target.value)} placeholder="250" />
            </div>
            <div className="form-group">
              <label className="form-label">Ancho interno (cm) *</label>
              <input type="number" min="0" step="1" value={form.internal_width}
                onChange={e => set('internal_width', e.target.value)} placeholder="240" />
            </div>
            <div className="form-group">
              <label className="form-label">Largo interno (cm) *</label>
              <input type="number" min="0" step="1" value={form.internal_length}
                onChange={e => set('internal_length', e.target.value)} placeholder="600" />
            </div>
          </div>

          <div className="form-grid form-grid-2">
            <div className="form-group">
              <label className="form-label">Capacidad máx. de peso (kg) *</label>
              <input type="number" min="0" step="10" value={form.max_weight}
                onChange={e => set('max_weight', e.target.value)} placeholder="5000" />
            </div>
            <div className="form-group">
              <label className="form-label">Volumen total calculado</label>
              <input value={volume()} readOnly
                style={{ background: 'var(--bg-3)', cursor: 'default', fontFamily: 'var(--mono)', fontSize: '0.85rem' }} />
            </div>
          </div>

          <div className="form-group" style={{ marginTop: 14 }}>
            <label className="form-label">Notas</label>
            <textarea value={form.notes} onChange={e => set('notes', e.target.value)}
              placeholder="Observaciones del vehículo…" style={{ minHeight: 60 }} />
          </div>

          {error && <p style={{ color: 'var(--danger)', fontSize: '0.8rem', marginTop: 8 }}>{error}</p>}
        </div>
        <div className="modal-footer">
          <button className="btn-secondary" onClick={onClose}>Cancelar</button>
          <button className="btn-primary" onClick={handleSubmit} disabled={saving}>
            {saving ? 'Guardando…' : (vehicle ? 'Actualizar' : 'Crear Vehículo')}
          </button>
        </div>
      </div>
    </div>
  );
};
