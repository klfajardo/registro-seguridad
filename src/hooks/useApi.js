const API_URL = '/api';

const cacheKey = 'registro-cache-v1';

function getCache() {
  try {
    const stored = localStorage.getItem(cacheKey);
    return stored ? JSON.parse(stored) : {};
  } catch (error) {
    console.error('No se pudo leer cache', error);
    return {};
  }
}

function setCache(next) {
  try {
    localStorage.setItem(cacheKey, JSON.stringify(next));
  } catch (error) {
    console.error('No se pudo guardar cache', error);
  }
}

export function useApi() {
  const cache = getCache();

  const saveCacheEntry = (key, value) => {
    const next = { ...cache, [key]: value };
    const keys = Object.keys(next);
    if (keys.length > 50) {
      const [first] = keys;
      delete next[first];
    }
    setCache(next);
  };

  const apiFetch = async (path, options = {}) => {
    const response = await fetch(`${API_URL}${path}`, {
      headers: {
        'Content-Type': 'application/json'
      },
      ...options
    });

    if (!response.ok) {
      throw new Error(`Error ${response.status}`);
    }
    return response.json();
  };

  const searchByCedula = async (cedula) => {
    if (cache[cedula]) return cache[cedula];
    const data = await apiFetch(`/personas/${cedula}`);
    saveCacheEntry(cedula, data);
    return data;
  };

  const searchByPlaca = async (placa) => {
    const key = `placa-${placa}`;
    if (cache[key]) return cache[key];
    const data = await apiFetch(`/vehiculos/${placa}`);
    saveCacheEntry(key, data);
    return data;
  };

  const fetchEvents = (range = '24h', search = '') => apiFetch(`/events?range=${range}&search=${encodeURIComponent(search)}`);
  const fetchHistory = (mode, query, range) => apiFetch(`/history?mode=${mode}&query=${encodeURIComponent(query)}&range=${range}`);
  const registerEvent = (payload) => apiFetch('/register', { method: 'POST', body: JSON.stringify(payload) });
  const syncPending = (payload) => apiFetch('/register/bulk', { method: 'POST', body: JSON.stringify({ events: payload }) });

  return { searchByCedula, searchByPlaca, fetchEvents, fetchHistory, registerEvent, syncPending };
}
