import React, { useEffect, useState } from 'react';

const exampleCode = '001230456789 Juan Perez';

export function ScanModal({ open, onClose, onResult }) {
  const [mockValue, setMockValue] = useState(exampleCode);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleMockScan = () => {
    const parsed = parseMock(mockValue);
    onResult(parsed);
    onClose();
  };

  return (
    <div className="modal-overlay">
      <div className="modal">
        <h2>Escanear cédula</h2>
        <p className="muted">Apunte la cámara al PDF417 del reverso.</p>
        <div className="scan-frame" />
        <p className="muted">Demo: pega el contenido capturado para probar.</p>
        <textarea
          className="input"
          value={mockValue}
          onChange={(e) => setMockValue(e.target.value)}
          rows={3}
        />
        <div className="modal-actions">
          <button className="btn ghost" onClick={onClose}>
            Cancelar
          </button>
          <button className="btn primary" onClick={handleMockScan}>
            Usar texto escaneado
          </button>
        </div>
      </div>
    </div>
  );
}

function parseMock(text) {
  const parts = text.trim().split(/\s+/);
  const cedula = parts.shift() || '';
  const nombre = parts.join(' ');
  return { cedula, nombreCompleto: nombre || 'Sin nombre', raw: text };
}
