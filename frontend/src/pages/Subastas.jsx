import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

const ESTADOS = { 1: 'Activa', 2: 'Pausada', 3: 'Finalizada', 4: 'Cancelada' };

export default function Subastas() {
  const [subastas, setSubastas] = useState([]);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [cerrando, setCerrando] = useState(false);

  async function load() {
    setLoading(true);
    try {
      setSubastas(await api.subastas());
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function cerrarVencidas() {
    setCerrando(true);
    setError('');
    try {
      const result = await api.cerrarVencidas();
      setMessage(result.mensaje);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setCerrando(false);
    }
  }

  if (loading) return <p className="muted">Cargando subastas...</p>;

  return (
    <section>
      <div className="section-head">
        <h2>Subastas</h2>
        <button className="btn btn-primary" onClick={cerrarVencidas} disabled={cerrando}>
          {cerrando ? 'Procesando...' : 'Cerrar subastas vencidas'}
        </button>
      </div>

      {message && <div className="alert success">{message}</div>}
      {error && <div className="alert error">{error}</div>}

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Subasta</th>
              <th>Producto</th>
              <th>Precio minimo</th>
              <th>Termino</th>
              <th>Estado</th>
              <th>Ofertas</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {subastas.map((s) => (
              <tr key={s.ID_SUBASTA}>
                <td>{s.ID_SUBASTA}</td>
                <td>{s.NOMBRE}</td>
                <td>{s.PRODUCTO}</td>
                <td>${Number(s.PRECIO_MINIMO).toLocaleString('es-CL')}</td>
                <td>{s.FECHA_FINALIZACION}</td>
                <td><span className="badge">{ESTADOS[s.ID_ESTADO_VENTA] || s.ESTADO}</span></td>
                <td>{s.OFERTAS}</td>
                <td>
                  <Link className="btn btn-ghost" to={`/subastas/${s.ID_SUBASTA}`}>Ver</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
