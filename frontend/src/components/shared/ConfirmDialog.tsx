import React from 'react';
import { AlertTriangle } from 'lucide-react';

interface Props {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<Props> = ({ message, onConfirm, onCancel }) => (
  <div className="modal-overlay">
    <div className="modal" style={{ maxWidth: 400 }}>
      <div className="modal-body" style={{ textAlign: 'center', paddingTop: 32 }}>
        <AlertTriangle size={40} color="var(--warning)" style={{ margin: '0 auto 16px' }} />
        <p style={{ fontSize: '0.95rem', marginBottom: 8 }}>{message}</p>
      </div>
      <div className="modal-footer" style={{ justifyContent: 'center' }}>
        <button className="btn-secondary" onClick={onCancel}>Cancelar</button>
        <button className="btn-danger" onClick={onConfirm}>Eliminar</button>
      </div>
    </div>
  </div>
);
