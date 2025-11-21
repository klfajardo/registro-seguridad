import React, { useEffect, useMemo, useState } from 'react';
import { Header } from './components/Header.jsx';
import { ScanModal } from './components/ScanModal.jsx';
import { EventList } from './components/EventList.jsx';
import { HistoryPanel } from './components/HistoryPanel.jsx';
import { PendingBadge } from './components/PendingBadge.jsx';
import { useApi } from './hooks/useApi.js';
import { useOfflineQueue } from './hooks/useOfflineQueue.js';

const defaultForm = {
  cedula: '',
  nombreCompleto: '',
  destino: '',
  conVehiculo: false,
  placa: '',
  tipo_evento: 'entrada',
  metodo_registro: 'manual',
  observacion_corta: ''
};

export default function App() {
  const api = useApi();
  const { pending, enqueue, flushNow } = useOfflineQueue();
  const [form, setForm] = useState(defaultForm);
  const [scanOpen, setScanOpen] = useState(false);
  const [events, setEvents] = useState([]);
  const [range, setRange] = useState('24h');
  const [search, setSearch] = useState('');
  const [historyMode, setHistoryMode] = useState('cedula');
  const [historyQuery, setHistoryQuery] = useState('');
  const [historyRange, setHistoryRange] = useState('24h');
  const [historyResults, setHistoryResults] = useState([]);
  const [placasPrevias, setPlacasPrevias] = useState([]);
  const [mensaje, setMensaje] = useState('');

  const now = useMemo(() => new Date(), [events.length, historyResults.length]);

  useEffect(() => {
    let active = true;
    const loadEvents = async () => {
      try {
        const data = await api.fetchEvents(range, search);
        if (active) setEvents(data);
      } catch (error) {
        console.warn('No se pudieron cargar eventos');
      }
    };
    loadEvents();
    const handle = setInterval(loadEvents, 12000);
    return () => {
      active = false;
      clearInterval(handle);
    };
  }, [api, range, search]);

  useEffect(() => {
    if (!form.cedula) return;
    const debounce = setTimeout(async () => {
      try {
        const persona = await api.searchByCedula(form.cedula);
        if (persona?.persona) {
          setForm((prev) => ({ ...prev, nombreCompleto: persona.persona.nombre_completo }));
          setPlacasPrevias(persona.vehiculos || []);
          if (persona.persona.sugerencia_tipo) {
            setForm((prev) => ({ ...prev, tipo_evento: persona.persona.sugerencia_tipo }));
          }
        }
      } catch (error) {
        setPlacasPrevias([]);
      }
    }, 400);
    return () => clearTimeout(debounce);
  }, [form.cedula, api]);

  useEffect(() => {
    if (!historyQuery) {
      setHistoryResults([]);
      return;
    }
    const delay = setTimeout(async () => {
      try {
        const data = await api.fetchHistory(historyMode, historyQuery, historyRange);
        setHistoryResults(data);
      } catch (error) {
        setHistoryResults([]);
      }
    }, 450);
    return () => clearTimeout(delay);
  }, [historyMode, historyQuery, historyRange, api]);

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleRegister = async () => {
    if (!form.cedula || !form.nombreCompleto || !form.destino) {
      setMensaje('Cédula, nombre y destino son obligatorios');
      return;
    }
    const payload = {
      cedula: form.cedula,
      nombre_completo: form.nombreCompleto,
      destino: form.destino,
      placa: form.conVehiculo ? form.placa : '',
      tipo_evento: form.tipo_evento,
      metodo_registro: form.metodo_registro,
      observacion_corta: form.observacion_corta
    };
    try {
      await api.registerEvent(payload);
      setMensaje('Evento registrado');
      setForm((prev) => ({ ...defaultForm, metodo_registro: prev.metodo_registro }));
      setPlacasPrevias([]);
      await flushNow();
    } catch (error) {
      enqueue(payload);
      setMensaje('Sin conexión. Guardado en pendientes.');
      setForm(defaultForm);
    }
  };

  const handleScanResult = (data) => {
    setForm((prev) => ({
      ...prev,
      cedula: data.cedula,
      nombreCompleto: data.nombreCompleto,
      metodo_registro: 'escaneo'
    }));
  };

  const setToggle = () => {
    setForm((prev) => ({ ...prev, tipo_evento: prev.tipo_evento === 'entrada' ? 'salida' : 'entrada' }));
  };

  const handlePlacaSuggestion = async () => {
    if (!form.placa) return;
    try {
      const resp = await api.searchByPlaca(form.placa);
      if (resp?.persona && resp.persona.cedula !== form.cedula) {
        setMensaje('Placa ya asociada a otra persona. Confirma antes de registrar.');
      }
      if (resp?.persona && !form.nombreCompleto) {
        setForm((prev) => ({ ...prev, cedula: resp.persona.cedula, nombreCompleto: resp.persona.nombre_completo }));
      }
    } catch (error) {
      // ignore
    }
  };

  return (
    <div className="app">
      <Header now={now} />
      <main className="layout">
        <section className="card">
          <div className="card-header">
            <div>
              <h2>Registro rápido</h2>
              <p className="muted">5-10 segundos por visitante</p>
            </div>
            <PendingBadge count={pending.length} />
          </div>
          <button className="btn scan" onClick={() => setScanOpen(true)}>
            Escanear cédula
          </button>
          <div className="form-grid">
            <label>
              Cédula
              <input
                className="input"
                value={form.cedula}
                onChange={(e) => handleChange('cedula', e.target.value)}
                inputMode="numeric"
                placeholder="##########"
              />
            </label>
            <label>
              Nombre completo
              <input
                className="input"
                value={form.nombreCompleto}
                onChange={(e) => handleChange('nombreCompleto', e.target.value)}
                placeholder="Nombre y apellidos"
              />
            </label>
            <label>
              Destino
              <input
                className="input"
                value={form.destino}
                onChange={(e) => handleChange('destino', e.target.value)}
                placeholder="Casa o área a visitar"
                required
              />
            </label>
            <label className="checkbox-row">
              <input
                type="checkbox"
                checked={form.conVehiculo}
                onChange={(e) => handleChange('conVehiculo', e.target.checked)}
              />
              Con vehículo
            </label>
            {form.conVehiculo && (
              <label>
                Placa
                <input
                  className="input"
                  value={form.placa}
                  onBlur={handlePlacaSuggestion}
                  onChange={(e) => handleChange('placa', e.target.value.toUpperCase())}
                  placeholder="ABC123"
                />
              </label>
            )}
            {placasPrevias.length > 0 && (
              <div className="pill-row">
                <span className="muted">Placas previas:</span>
                {placasPrevias.map((p) => (
                  <button key={p.placa} className={`chip ${form.placa === p.placa ? 'active' : ''}`} onClick={() => handleChange('placa', p.placa)}>
                    {p.placa}
                  </button>
                ))}
                <button className="chip" onClick={() => handleChange('placa', '')}>
                  Placa nueva
                </button>
              </div>
            )}
            <div className="toggle-row">
              <span>Entrada/Salida</span>
              <button className={`toggle ${form.tipo_evento}`} onClick={setToggle}>
                {form.tipo_evento === 'entrada' ? 'Entrada' : 'Salida'}
              </button>
            </div>
          </div>
          {mensaje && <div className="toast">{mensaje}</div>}
          <div className="actions">
            <button className="btn primary" onClick={handleRegister}>
              Registrar
            </button>
          </div>
          <div className="filters">
            <div className="chip-row">
              {['24h', '7d', 'all'].map((r) => (
                <button key={r} className={`chip ${range === r ? 'active' : ''}`} onClick={() => setRange(r)}>
                  {r === 'all' ? 'Todo' : r}
                </button>
              ))}
            </div>
            <input
              className="input"
              placeholder="Buscar rápido (cédula, placa, nombre)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <EventList events={events} />
        </section>
        <HistoryPanel
          mode={historyMode}
          query={historyQuery}
          range={historyRange}
          onModeChange={setHistoryMode}
          onRangeChange={setHistoryRange}
          onQueryChange={setHistoryQuery}
          results={historyResults}
        />
      </main>
      <footer className="footer">Aviso: datos mínimos para control de acceso. Sin compartir.</footer>
      <ScanModal open={scanOpen} onClose={() => setScanOpen(false)} onResult={handleScanResult} />
    </div>
  );
}
