import express from 'express';
import cors from 'cors';
import { v4 as uuid } from 'uuid';

const app = express();
app.use(cors());
app.use(express.json());

let personas = [
  {
    cedula: '0102030405',
    nombre_completo: 'Ana Rojas',
    ultima_visita: new Date().toISOString(),
    notas: ''
  }
];

let vehiculos = [
  { placa: 'ABC123', persona_cedula: '0102030405', tipo: 'sedan', activo: true }
];

let eventos = [
  {
    id_evento: uuid(),
    persona_cedula: '0102030405',
    vehiculo_placa: 'ABC123',
    destino: 'Casa 12',
    tipo_evento: 'entrada',
    fecha_hora: new Date().toISOString(),
    metodo_registro: 'manual',
    observacion_corta: ''
  }
];

const parseRange = (range) => {
  const now = Date.now();
  if (range === '24h') return now - 24 * 60 * 60 * 1000;
  if (range === '7d') return now - 7 * 24 * 60 * 60 * 1000;
  return 0;
};

const attachData = (event) => {
  const persona = personas.find((p) => p.cedula === event.persona_cedula);
  const vehiculo = vehiculos.find((v) => v.placa === event.vehiculo_placa);
  return { ...event, persona, vehiculo };
};

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.get('/api/events', (req, res) => {
  const { range = '24h', search = '' } = req.query;
  const minDate = parseRange(range);
  const filtered = eventos
    .filter((ev) => new Date(ev.fecha_hora).getTime() >= minDate)
    .filter((ev) => {
      if (!search) return true;
      const persona = personas.find((p) => p.cedula === ev.persona_cedula);
      const vehiculo = vehiculos.find((v) => v.placa === ev.vehiculo_placa);
      return (
        ev.destino.toLowerCase().includes(search.toLowerCase()) ||
        persona?.nombre_completo.toLowerCase().includes(search.toLowerCase()) ||
        persona?.cedula.includes(search) ||
        vehiculo?.placa.includes(search)
      );
    })
    .sort((a, b) => new Date(b.fecha_hora) - new Date(a.fecha_hora))
    .map(attachData);
  res.json(filtered);
});

app.get('/api/personas/:cedula', (req, res) => {
  const cedula = req.params.cedula;
  const persona = personas.find((p) => p.cedula === cedula);
  if (!persona) return res.json({ persona: null, vehiculos: [] });
  const personaVehiculos = vehiculos.filter((v) => v.persona_cedula === cedula);
  const lastEvent = eventos.find((ev) => ev.persona_cedula === cedula);
  let sugerencia_tipo;
  if (lastEvent && lastEvent.tipo_evento === 'entrada') sugerencia_tipo = 'salida';
  res.json({ persona: { ...persona, sugerencia_tipo }, vehiculos: personaVehiculos });
});

app.get('/api/vehiculos/:placa', (req, res) => {
  const placa = req.params.placa.toUpperCase();
  const vehiculo = vehiculos.find((v) => v.placa === placa);
  if (!vehiculo) return res.json({ vehiculo: null, persona: null });
  const persona = personas.find((p) => p.cedula === vehiculo.persona_cedula);
  res.json({ vehiculo, persona });
});

app.get('/api/history', (req, res) => {
  const { mode = 'cedula', query = '', range = '24h' } = req.query;
  const minDate = parseRange(range);
  const filtered = eventos
    .filter((ev) => new Date(ev.fecha_hora).getTime() >= minDate)
    .filter((ev) => {
      const persona = personas.find((p) => p.cedula === ev.persona_cedula);
      const vehiculo = vehiculos.find((v) => v.placa === ev.vehiculo_placa);
      if (!query) return false;
      const q = query.toLowerCase();
      if (mode === 'cedula') return persona?.cedula.toLowerCase().includes(q);
      if (mode === 'nombre') return persona?.nombre_completo.toLowerCase().includes(q);
      if (mode === 'placa') return vehiculo?.placa.toLowerCase().includes(q);
      return false;
    })
    .sort((a, b) => new Date(b.fecha_hora) - new Date(a.fecha_hora))
    .map(attachData);
  res.json(filtered);
});

app.post('/api/register', (req, res) => {
  const { cedula, nombre_completo, destino, placa, tipo_evento, metodo_registro, observacion_corta } = req.body;
  if (!cedula || !nombre_completo || !destino) {
    return res.status(400).json({ message: 'Datos obligatorios faltantes' });
  }
  let persona = personas.find((p) => p.cedula === cedula);
  if (!persona) {
    persona = { cedula, nombre_completo, ultima_visita: new Date().toISOString(), notas: '' };
    personas.push(persona);
  } else {
    persona.nombre_completo = nombre_completo;
    persona.ultima_visita = new Date().toISOString();
  }

  let vehiculoPlaca = '';
  if (placa) {
    const existing = vehiculos.find((v) => v.placa === placa);
    if (!existing) {
      vehiculos.push({ placa, persona_cedula: cedula, activo: true, tipo: '' });
      vehiculoPlaca = placa;
    } else {
      vehiculoPlaca = existing.placa;
      if (existing.persona_cedula !== cedula) {
        existing.persona_cedula = cedula; // reasignación simple por ahora
      }
    }
  }

  const event = {
    id_evento: uuid(),
    persona_cedula: cedula,
    vehiculo_placa: vehiculoPlaca || null,
    destino,
    tipo_evento: tipo_evento || 'entrada',
    fecha_hora: new Date().toISOString(),
    metodo_registro: metodo_registro || 'manual',
    observacion_corta: observacion_corta || ''
  };
  eventos.unshift(event);
  res.json(attachData(event));
});

app.post('/api/register/bulk', (req, res) => {
  const { events: incoming = [] } = req.body;
  incoming.forEach((payload) => {
    const { cedula, nombre_completo, destino, placa, tipo_evento, metodo_registro, observacion_corta } = payload;
    if (!cedula || !nombre_completo || !destino) return;
    let persona = personas.find((p) => p.cedula === cedula);
    if (!persona) {
      persona = { cedula, nombre_completo, ultima_visita: new Date().toISOString(), notas: '' };
      personas.push(persona);
    }
    let vehiculoPlaca = '';
    if (placa) {
      const existing = vehiculos.find((v) => v.placa === placa);
      if (!existing) {
        vehiculos.push({ placa, persona_cedula: cedula, activo: true, tipo: '' });
        vehiculoPlaca = placa;
      } else {
        vehiculoPlaca = existing.placa;
      }
    }
    const event = {
      id_evento: uuid(),
      persona_cedula: cedula,
      vehiculo_placa: vehiculoPlaca || null,
      destino,
      tipo_evento: tipo_evento || 'entrada',
      fecha_hora: new Date().toISOString(),
      metodo_registro: metodo_registro || 'manual',
      observacion_corta: observacion_corta || ''
    };
    eventos.unshift(event);
  });
  res.json({ saved: incoming.length });
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`API levantada en puerto ${PORT}`);
});
