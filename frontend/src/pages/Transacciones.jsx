import { useEffect, useState } from 'react';
import { api } from '../api.js';

export default function Transacciones() {
  const [transacciones, setTransacciones] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .transacciones()
      .then(setTransacciones)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="muted">Cargando transacciones...</p>;
  if (error) return <div className="alert error">{error}</div>;

  return (
    <section>
      <div className="section-head">
        <h2>Transacciones</h2>
        <span className="badge">{transacciones.length} registros</span>
      </div>

      {transacciones.length === 0 ? (
        <p className="muted">
          No hay transacciones aun. Cierra subastas vencidas para generarlas.
        </p>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Subasta</th>
                <th>Producto</th>
                <th>Ganador</th>
                <th>Vendedor</th>
                <th>Monto final</th>
                <th>Comision</th>
                <th>Neto vendedor</th>
                <th>Fecha</th>
              </tr>
            </thead>
            <tbody>
              {transacciones.map((t) => (
                <tr key={t.ID_TRANSACCION}>
                  <td>{t.ID_TRANSACCION}</td>
                  <td>{t.ID_SUBASTA}</td>
                  <td>{t.PRODUCTO}</td>
                  <td>{t.GANADOR}</td>
                  <td>{t.VENDEDOR}</td>
                  <td>${Number(t.MONTO_FINAL).toLocaleString('es-CL')}</td>
                  <td>${Number(t.COMISION_PLATAFORMA).toLocaleString('es-CL')}</td>
                  <td>${Number(t.MONTO_VENDEDOR).toLocaleString('es-CL')}</td>
                  <td>{t.FECHA_CIERRE}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
