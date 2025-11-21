import React from 'react';

export function PendingBadge({ count }) {
  if (!count) return null;
  return <div className="pending">Pendientes: {count}</div>;
}
