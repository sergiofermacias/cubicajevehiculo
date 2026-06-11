import React, { useEffect, useState } from 'react';
import { Package, Truck, Play, TrendingUp } from 'lucide-react';
import { productsApi, vehiclesApi } from '../services/api';

export const DashboardPage: React.FC = () => {
  const [productCount, setProductCount] = useState(0);
  const [vehicleCount, setVehicleCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([productsApi.list(), vehiclesApi.list()])
      .then(([p, v]) => {
        setProductCount(p.length);
        setVehicleCount(v.length);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <div className="page-header">
        <h2>Dashboard</h2>
        <p>Bienvenido al sistema de cubicación y simulación de carga de electrodomésticos</p>
      </div>
      <div className="page-body">
        <div className="stats-grid" style={{ marginBottom: 28 }}>
          <div className="stat-card" style={{ borderColor: 'rgba(59,130,246,0.3)' }}>
            <div className="stat-label">Productos registrados</div>
            <div className="stat-value" style={{ color: 'var(--accent)' }}>
              {loading ? '—' : productCount}
            </div>
            <div className="stat-sub">en base de datos</div>
          </div>
          <div className="stat-card" style={{ borderColor: 'rgba(16,185,129,0.3)' }}>
            <div className="stat-label">Vehículos disponibles</div>
            <div className="stat-value" style={{ color: 'var(--success)' }}>
              {loading ? '—' : vehicleCount}
            </div>
            <div className="stat-sub">en flota</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16 }}>
          {[
            {
              icon: <Package size={28} color="var(--accent)" />,
              title: 'Gestión de Productos',
              desc: 'Registra electrodomésticos con sus dimensiones exactas, peso y restricciones logísticas. Importa/exporta desde Excel.',
            },
            {
              icon: <Truck size={28} color="var(--success)" />,
              title: 'Gestión de Vehículos',
              desc: 'Administra tu flota con dimensiones internas y capacidad de carga máxima para cada vehículo.',
            },
            {
              icon: <Play size={28} color="var(--warning)" />,
              title: 'Simulador de Carga',
              desc: 'Ejecuta el algoritmo 3D Bin Packing para determinar si una carga cabe y optimizar su distribución.',
            },
            {
              icon: <TrendingUp size={28} color="#a855f7" />,
              title: 'Visualización 3D',
              desc: 'Ve la posición exacta de cada producto en el vehículo con vista interactiva rotable y controles de cámara.',
            },
          ].map(card => (
            <div key={card.title} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {card.icon}
              <div>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 6 }}>{card.title}</h3>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-2)', lineHeight: 1.6 }}>{card.desc}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="card" style={{ marginTop: 24 }}>
          <div className="card-title">📋 Instrucciones de uso rápido</div>
          <ol style={{ paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.85rem', color: 'var(--text-2)' }}>
            <li>Ve a <strong style={{ color: 'var(--text-1)' }}>Productos</strong> y crea los electrodomésticos con sus dimensiones reales (alto, ancho, largo en cm) y restricciones.</li>
            <li>Ve a <strong style={{ color: 'var(--text-1)' }}>Vehículos</strong> y registra los camiones o furgones con sus medidas internas y capacidad de peso.</li>
            <li>Ve al <strong style={{ color: 'var(--text-1)' }}>Simulador</strong>, selecciona el vehículo, agrega los productos con sus cantidades y presiona <em>Ejecutar Simulación</em>.</li>
            <li>Revisa el resultado 3D interactivo, las estadísticas de ocupación y exporta el reporte en PDF o Excel.</li>
          </ol>
        </div>
      </div>
    </>
  );
};
