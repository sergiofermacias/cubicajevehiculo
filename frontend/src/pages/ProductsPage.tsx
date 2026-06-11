import React, { useEffect, useState, useRef } from 'react';
import { Plus, Upload, Download, Pencil, Trash2, Package } from 'lucide-react';
import toast from 'react-hot-toast';
import { productsApi } from '../services/api';
import { Product, ProductForm } from '../types';
import { ProductFormModal } from '../components/products/ProductFormModal';
import { ConfirmDialog } from '../components/shared/ConfirmDialog';

export const ProductsPage: React.FC = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState<Product | null>(null);
  const [search, setSearch] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    try {
      const data = await productsApi.list();
      setProducts(data);
    } catch {
      toast.error('Error al cargar productos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSave = async (form: ProductForm) => {
    if (editing) {
      await productsApi.update(editing.id, form);
      toast.success('Producto actualizado');
    } else {
      await productsApi.create(form);
      toast.success('Producto creado');
    }
    setShowForm(false);
    setEditing(null);
    load();
  };

  const handleDelete = async () => {
    if (!deleting) return;
    await productsApi.delete(deleting.id);
    toast.success('Producto eliminado');
    setDeleting(null);
    load();
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const r = await productsApi.importExcel(file);
      toast.success(`Importado: ${r.created} nuevos, ${r.updated} actualizados`);
      if (r.errors?.length) toast.error(`${r.errors.length} filas con error`);
      load();
    } catch {
      toast.error('Error al importar');
    }
    e.target.value = '';
  };

  const filtered = products.filter(p =>
    p.reference.toLowerCase().includes(search.toLowerCase()) ||
    p.brand.toLowerCase().includes(search.toLowerCase()) ||
    p.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <>
      <div className="page-header">
        <h2>Productos</h2>
        <p>Base de datos de electrodomésticos con sus dimensiones y restricciones logísticas</p>
      </div>
      <div className="page-body">
        <div className="toolbar">
          <input
            style={{ maxWidth: 260 }}
            placeholder="Buscar por referencia, marca…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
          <span className="toolbar-sep" />
          <input ref={fileRef} type="file" accept=".xlsx,.xls" style={{ display: 'none' }} onChange={handleImport} />
          <button className="btn-secondary btn-sm" onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> Importar Excel
          </button>
          <button className="btn-secondary btn-sm" onClick={productsApi.exportExcel}>
            <Download size={14} /> Exportar Excel
          </button>
          <button className="btn-primary btn-sm" onClick={() => { setEditing(null); setShowForm(true); }}>
            <Plus size={14} /> Nuevo Producto
          </button>
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          {loading ? (
            <div className="empty-state"><p>Cargando…</p></div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <Package />
              <p>{search ? 'Sin resultados' : 'No hay productos. Crea el primero.'}</p>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Referencia</th>
                  <th>Marca</th>
                  <th>Categoría</th>
                  <th>Alto</th>
                  <th>Ancho</th>
                  <th>Largo</th>
                  <th>Peso</th>
                  <th>Volumen</th>
                  <th>Frágil</th>
                  <th>Apilable</th>
                  <th style={{ width: 90 }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id}>
                    <td className="mono">{p.reference}</td>
                    <td>{p.brand}</td>
                    <td><span className="badge badge-info">{p.category || '—'}</span></td>
                    <td className="mono">{p.height} cm</td>
                    <td className="mono">{p.width} cm</td>
                    <td className="mono">{p.depth} cm</td>
                    <td className="mono">{p.weight} kg</td>
                    <td className="mono">{p.volume.toFixed(4)} m³</td>
                    <td>
                      <span className={`badge ${p.is_fragile ? 'badge-warn' : 'badge-no'}`}>
                        {p.is_fragile ? 'Sí' : 'No'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${p.can_stack ? 'badge-yes' : 'badge-no'}`}>
                        {p.can_stack ? `Sí (${p.max_stack})` : 'No'}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4 }}>
                        <button
                          className="btn-icon btn-secondary btn-sm"
                          title="Editar"
                          onClick={() => { setEditing(p); setShowForm(true); }}
                        ><Pencil size={13} /></button>
                        <button
                          className="btn-icon btn-danger btn-sm"
                          title="Eliminar"
                          onClick={() => setDeleting(p)}
                        ><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-3)', marginTop: 10 }}>
          {filtered.length} producto{filtered.length !== 1 ? 's' : ''}
        </p>
      </div>

      {showForm && (
        <ProductFormModal
          product={editing}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditing(null); }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          message={`¿Eliminar "${deleting.reference}"? Esta acción no se puede deshacer.`}
          onConfirm={handleDelete}
          onCancel={() => setDeleting(null)}
        />
      )}
    </>
  );
};
