function cleanOracleMessage(message) {
  if (!message) return 'Error interno del servidor.';
  const firstLine = String(message).split('\n')[0];
  const idx = firstLine.indexOf('ORA-');
  return idx >= 0 ? firstLine.slice(idx).trim() : firstLine.trim();
}

export function errorHandler(err, _req, res, _next) {
  console.error('[ERROR]', err.message);

  const message = cleanOracleMessage(err.message);
  let status = 500;

  const match = /ORA-(\d{5})/.exec(message);
  if (match) {
    const code = Number(match[1]);
    if (code >= 20000 && code <= 20999) status = 400; // reglas de negocio
    if (code === 1) status = 409;                     // unique constraint
    if (code === 2291 || code === 2292) status = 409; // FK
  }

  res.status(status).json({ error: message });
}
