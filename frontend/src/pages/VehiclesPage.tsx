import React, { useEffect, useState } from 'react';
import { Plus, Download, Pencil, Trash2, Truck } from 'lucide-react';
import toast from 'react-hot-toast';
import { vehiclesApi } from '../services/api';
import { Vehicle, VehicleForm } from '../types';
import { VehicleFormModal } from '../components/vehicles/VehicleFormModal';
import { ConfirmDialog } from '../components/shared/ConfirmDialog';

export const VehiclesPage: React.FC = () => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Vehicle | null>(null);
  const [deleting, setDeleting] = useState<Vehicle | null>(null);

  const load = async () => {
    try {
      setVehicles(await vehiclesApi.list());
    } catch {
      toast.error('Error al cargar vehículos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSave = async (form: VehicleForm) => {
    if (editing) {
      await vehiclesApi.update(editing.id, form);
      toast.success('Vehículo actualizado');
    } else {
      await vehiclesApi.create(form);
      toast.success('Vehículo creado');
    }
    setShowForm(false);
    setEditing(null);
    load();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    await vehiclesApi.delete(deleting.id);
    toast.success('Vehículo eliminado');
    setDeleting(null);
    load();
  };

  return (
    <>
      <div className="page-header">
        <h2>Vehículos</h2>
        <p>Administra la flota de vehículos con sus dimensiones internas y capacidades</p>
      </div>
      <div className="page-body">
        <div className="toolbar">
          <span className="toolbar-sep" />
          <button className="btn-secondary btn-sm" onClick={vehiclesApi.exportExcel}>
            <Download size={14} /> Exportar Excel
          </button>
          <button className="btn-primary btn-sm" onClick={() => { setEditing(null); setShowForm(true); }}>
            <Plus size={14} /> Nuevo Vehículo
          </button>
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div className="empty-state"><p>Cargando…</p></div>
          ) : vehicles.length === 0 ? (
            <div className="empty-state">
              <Truck />
              <p>No hay vehículos. Crea el primero.</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nombre</th>
                  <th>Alto</th>
                  <th>Ancho</th>
                  <th>Largo</th>
                  <th>Volumen</th>
                  <th>Peso Máx.</th>
                  <th>Notas</th>
                  <th style={{ width: 90 }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {vehicles.map(v => (
                  <tr key={v.id}>
                    <td style={{ fontWeight: 600, color: 'var(--text-1)' }}>{v.name}</td>
                    <td className="mono">{v.internal_height} cm</td>
                    <td className="mono">{v.internal_width} cm</td>
                    <td className="mono">{v.internal_length} cm</td>
                    <td className="mono" style={{ color: 'var(--accent)' }}>{v.volume.toFixed(4)} m³</td>
                    <td className="mono">{v.max_weight.toLocaleString()} kg</td>
                    <td style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {v.notes || '—'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button className="btn-icon btn-secondary btn-sm" onClick={() => { setEditing(v); setShowForm(true); }}>
                          <Pencil size={13} />
                        </button>
                        <button className="btn-icon btn-danger btn-sm" onClick={() => setDeleting(v)}>
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-3)', marginTop: 10 }}>
          {vehicles.length} vehículo{vehicles.length !== 1 ? 's' : ''}
        </p>
      </div>

      {showForm && (
        <VehicleFormModal vehicle={editing} onSave={handleSave}
          onClose={() => { setShowForm(false); setEditing(null); }} />
      )}
      {deleting && (
        <ConfirmDialog
          message={`¿Eliminar "${deleting.name}"?`}
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
};
