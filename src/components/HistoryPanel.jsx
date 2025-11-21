import React from 'react';

export function HistoryPanel({ mode, query, range, onModeChange, onRangeChange, onQueryChange, results }) {
  return (
    <section className="card">
      <div className="card-header">
        <h3>Historial</h3>
        <div className="chip-row">
          {['24h', '7d', 'all'].map((r) => (
            <button key={r} className={`chip ${range === r ? 'active' : ''}`} onClick={() => onRangeChange(r)}>
              {r === 'all' ? 'Todo' : r}
            </button>
          ))}
        </div>
      </div>
      <div className="tabs">
        {['cedula', 'nombre', 'placa'].map((m) => (
          <button key={m} className={`tab ${mode === m ? 'active' : ''}`} onClick={() => onModeChange(m)}>
            {m === 'cedula' ? 'Cédula' : m === 'placa' ? 'Placa' : 'Nombre'}
          </button>
        ))}
      </div>
      <input
        className="input"
        placeholder={`Buscar por ${mode}`}
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
      />
      <div className="history-table">
        <div className="history-header">
          <span>Fecha/Hora</span>
          <span>Persona</span>
          <span>Placa</span>
          <span>Destino</span>
          <span>Tipo</span>
        </div>
        {results.length ? (
          results.map((item) => (
            <div className="history-row" key={item.id_evento}>
              <span>{new Date(item.fecha_hora).toLocaleString('es-CR', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</span>
              <span>{item.persona?.nombre_completo || 'Visitante'}</span>
              <span>{item.vehiculo?.placa || '—'}</span>
              <span>{item.destino}</span>
              <span className={item.tipo_evento === 'entrada' ? 'badge entrada' : 'badge salida'}>{item.tipo_evento}</span>
            </div>
          ))
        ) : (
          <p className="muted">Sin resultados.</p>
        )}
      </div>
    </section>
  );
}
