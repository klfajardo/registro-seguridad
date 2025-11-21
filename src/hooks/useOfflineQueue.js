import { useEffect, useState } from 'react';
import { useApi } from './useApi';

const queueKey = 'registro-offline-queue';

const loadQueue = () => {
  try {
    const stored = localStorage.getItem(queueKey);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('No se pudo leer queue', error);
    return [];
  }
};

const saveQueue = (items) => {
  try {
    localStorage.setItem(queueKey, JSON.stringify(items));
  } catch (error) {
    console.error('No se pudo guardar queue', error);
  }
};

export function useOfflineQueue() {
  const api = useApi();
  const [pending, setPending] = useState(loadQueue());

  useEffect(() => {
    const handle = setInterval(async () => {
      if (!pending.length) return;
      try {
        await api.syncPending(pending);
        setPending([]);
        saveQueue([]);
      } catch (error) {
        console.warn('Sin conexión, no se pudo sincronizar');
      }
    }, 8000);

    return () => clearInterval(handle);
  }, [pending, api]);

  const enqueue = (item) => {
    const next = [...pending, item];
    setPending(next);
    saveQueue(next);
  };

  const flushNow = async () => {
    if (!pending.length) return;
    try {
      await api.syncPending(pending);
      setPending([]);
      saveQueue([]);
    } catch (error) {
      console.warn('Aún sin conexión, pendientes siguen en cola');
    }
  };

  return { pending, enqueue, flushNow };
}
