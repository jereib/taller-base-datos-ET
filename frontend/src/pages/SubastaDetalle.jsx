import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api.js';

const ESTADOS = { 1: 'Activa', 2: 'Pausada', 3: 'Finalizada', 4: 'Cancelada' };

export default function SubastaDetalle() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [monto, setMonto] = useState('');
  const [comentario, setComentario] = useState('');

  async function load() {
    setLoading(true);
    try {
      setData(await api.subasta(id));
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function ofertar(e) {
    e.preventDefault();
    setError('');
    try {
      await api.ofertar(id, Number(monto), comentario);
      setMessage('Oferta registrada correctamente.');
      setMonto('');
      setComentario('');
      setTimeout(() => setMessage(''), 3500);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <p className="muted">Cargando subasta...</p>;
  if (error && !data) return <div className="alert error">{error}</div>;
  if (!data) return null;

  const { subasta, ofertas, top3 } = data;
  const activa = subasta.ID_ESTADO_VENTA === 1;

  return (
    <section>
      <div className="section-head">
        <h2>{subasta.NOMBRE}</h2>
        <Link className="btn btn-ghost" to="/subastas">Volver</Link>
      </div>

      {message && <div className="alert success">{message}</div>}
      {error && <div className="alert error">{error}</div>}

      <div className="grid-2">
        <div className="card">
          <h3>Detalle</h3>
          <dl className="kv">
            <dt>Producto</dt><dd>{subasta.PRODUCTO}</dd>
            <dt>Vendedor</dt><dd>{subasta.VENDEDOR}</dd>
            <dt>Precio minimo</dt><dd>${Number(subasta.PRECIO_MINIMO).toLocaleString('es-CL')}</dd>
            <dt>Termino</dt><dd>{subasta.FECHA_FINALIZACION}</dd>
            <dt>Estado</dt><dd><span className="badge">{ESTADOS[subasta.ID_ESTADO_VENTA]}</span></dd>
          </dl>
        </div>

        <div className="card">
          <h3>TOP 3 pujas</h3>
          <p className="muted">Calculado por fn_top3_pujas (VARRAY/RECORD del bloque original).</p>
          {top3.length === 0 ? (
            <p className="muted">Sin ofertas aun.</p>
          ) : (
            <table>
              <thead>
                <tr><th>#</th><th>Postor</th><th>Monto</th><th>Fecha</th></tr>
              </thead>
              <tbody>
                {top3.map((t, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{t.NOMBRE_COMPLETO}</td>
                    <td>${Number(t.MONTO).toLocaleString('es-CL')}</td>
                    <td>{t.FECHA_OFERTA}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="card">
        <h3>Ofertar</h3>
        {activa ? (
          <form onSubmit={ofertar} className="form-inline">
            <input
              type="number"
              placeholder="Monto"
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              required
            />
            <input
              placeholder="Comentario (opcional)"
              value={comentario}
              onChange={(e) => setComentario(e.target.value)}
            />
            <button className="btn btn-primary" type="submit">Ofertar</button>
          </form>
        ) : (
          <p className="muted">La subasta no esta activa; no admite ofertas.</p>
        )}
        <p className="hint">
          Validaciones y registro mediante sp_registrar_oferta (excepciones de estado y plazo).
        </p>
      </div>

      <div className="card">
        <h3>Todas las ofertas ({ofertas.length})</h3>
        {ofertas.length === 0 ? (
          <p className="muted">Sin ofertas registradas.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>ID</th><th>Postor</th><th>Monto</th><th>Fecha</th><th>Comentario</th></tr>
              </thead>
              <tbody>
                {ofertas.map((o) => (
                  <tr key={o.ID_OFERTA}>
                    <td>{o.ID_OFERTA}</td>
                    <td>{o.POSTOR}</td>
                    <td>${Number(o.MONTO).toLocaleString('es-CL')}</td>
                    <td>{o.FECHA_OFERTA}</td>
                    <td>{o.COMENTARIO || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
}
