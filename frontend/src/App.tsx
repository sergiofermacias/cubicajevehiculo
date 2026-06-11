import React, { useState } from 'react';
import { Toaster } from 'react-hot-toast';
import { LayoutDashboard, Package, Truck, Play } from 'lucide-react';
import { DashboardPage } from './pages/DashboardPage';
import { ProductsPage } from './pages/ProductsPage';
import { VehiclesPage } from './pages/VehiclesPage';
import { SimulatorPage } from './pages/SimulatorPage';

type Page = 'dashboard' | 'products' | 'vehicles' | 'simulator';

const NAV: { id: Page; label: string; icon: React.ReactNode }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={16} /> },
  { id: 'products', label: 'Productos', icon: <Package size={16} /> },
  { id: 'vehicles', label: 'Vehículos', icon: <Truck size={16} /> },
  { id: 'simulator', label: 'Simulador', icon: <Play size={16} /> },
];

export default function App() {
  const [page, setPage] = useState<Page>('dashboard');

  const renderPage = () => {
    switch (page) {
      case 'dashboard': return <DashboardPage />;
      case 'products': return <ProductsPage />;
      case 'vehicles': return <VehiclesPage />;
      case 'simulator': return <SimulatorPage />;
    }
  };

  return (
    <>
      <div className="app-shell">
        <nav className="sidebar">
          <div className="sidebar-logo">
            <h1>📦 Cubicación 3D</h1>
            <span>Logística de Electrodomésticos</span>
          </div>
          <div className="sidebar-nav">
            <div className="nav-section-label">Menú</div>
            {NAV.map(n => (
              <button
                key={n.id}
                className={`nav-item ${page === n.id ? 'active' : ''}`}
                onClick={() => setPage(n.id)}
              >
                {n.icon}
                {n.label}
              </button>
            ))}
          </div>
          <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', fontSize: '0.7rem', color: 'var(--text-3)' }}>
            v1.0 · FastAPI + React + Three.js
          </div>
        </nav>

        <main className="main-content">
          {renderPage()}
        </main>
      </div>

      <Toaster
        position="bottom-right"
        toastOptions={{
          style: {
            background: 'var(--bg-2)',
            border: '1px solid var(--border)',
            color: 'var(--text-1)',
            fontFamily: 'var(--sans)',
            fontSize: '0.85rem',
          },
          success: { iconTheme: { primary: '#10b981', secondary: '#fff' } },
          error: { iconTheme: { primary: '#ef4444', secondary: '#fff' } },
        }}
      />
    </>
  );
}
