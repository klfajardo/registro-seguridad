import React from 'react';

export function EventList({ events }) {
  if (!events.length) {
    return <p className="muted">Sin eventos aún.</p>;
  }
  return (
    <ul className="event-list">
      {events.map((item) => (
        <li key={item.id_evento} className="event-item">
          <div>
            <p className="event-time">{new Date(item.fecha_hora).toLocaleString('es-CR', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit' })}</p>
            <p className="event-person">{item.persona?.nombre_completo || 'Visitante'}</p>
            <p className="event-destino">{item.destino}</p>
          </div>
          <div className={`event-tag ${item.tipo_evento === 'entrada' ? 'entrada' : 'salida'}`}>
            {item.tipo_evento}
          </div>
        </li>
      ))}
    </ul>
  );
}
