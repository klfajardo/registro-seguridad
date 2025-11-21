import React from 'react';

export function Header({ now }) {
  return (
    <header className="app-header">
      <div className="brand">
        <div className="logo-circle">RS</div>
        <div>
          <p className="brand-title">Registro Seguridad</p>
          <p className="brand-subtitle">Condominio</p>
        </div>
      </div>
      <div className="datetime">
        <p className="now">{now.toLocaleDateString('es-CR')}</p>
        <p className="now">{now.toLocaleTimeString('es-CR', { hour: '2-digit', minute: '2-digit' })}</p>
      </div>
    </header>
  );
}
