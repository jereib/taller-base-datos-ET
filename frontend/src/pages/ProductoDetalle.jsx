import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { api } from '../api.js';

export default function ProductoDetalle() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [nuevoPrecio, setNuevoPrecio] = useState('');
  const [variacion, setVariacion] = useState(null);

  const [accesorio, setAccesorio] = useState('');
  const [etiqueta, setEtiqueta] = useState('');
  const [specsJson, setSpecsJson] = useState('');
  const [estadoJson, setEstadoJson] = useState('');

  const [nuevaCategoria, setNuevaCategoria] = useState('');
  const [nuevaSpecsJson, setNuevaSpecsJson] = useState('{}');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const result = await api.producto(id);
      setData(result);
      setSpecsJson(JSON.stringify(result.especificaciones?.especificaciones || {}, null, 2));
      setEstadoJson(JSON.stringify(result.especificaciones?.estado_detalle || {}, null, 2));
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

  function flash(msg) {
    setMessage(msg);
    setError('');
    setTimeout(() => setMessage(''), 3500);
  }

  async function previsualizarVariacion() {
    const precio = Number(nuevoPrecio);
    if (!precio || !data) return;
    try {
      const result = await api.variacion(data.producto.PRECIO, precio);
      setVariacion(result.variacion);
    } catch (err) {
      setVariacion(null);
    }
  }

  async function actualizarPrecio(e) {
    e.preventDefault();
    setError('');
    try {
      await api.actualizarPrecio(id, Number(nuevoPrecio));
      flash('Precio actualizado. El trigger registro la auditoria.');
      setNuevoPrecio('');
      setVariacion(null);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  async function agregar(campo, valor, reset) {
    if (!valor) return;
    try {
      await api.pushArray(id, campo, valor);
      reset('');
      await load();
      flash('Ficha tecnica actualizada ($push).');
    } catch (err) {
      setError(err.message);
    }
  }

  async function quitar(campo, valor) {
    try {
      await api.pullArray(id, campo, valor);
      await load();
      flash('Ficha tecnica actualizada ($pull).');
    } catch (err) {
      setError(err.message);
    }
  }

  async function guardarSpecs(e) {
    e.preventDefault();
    setError('');
    try {
      const especificaciones = JSON.parse(specsJson || '{}');
      const estado_detalle = JSON.parse(estadoJson || '{}');
      await api.actualizarSpecs(id, { especificaciones, estado_detalle });
      await load();
      flash('Especificaciones actualizadas ($set).');
    } catch (err) {
      setError(err.message.includes('JSON') ? 'JSON invalido en las especificaciones.' : err.message);
    }
  }

  async function crearSpecs(e) {
    e.preventDefault();
    setError('');
    try {
      const especificaciones = JSON.parse(nuevaSpecsJson || '{}');
      await api.crearSpecs(id, {
        categoria: nuevaCategoria || 'Sin categoria',
        especificaciones,
        estado_detalle: {},
        accesorios_incluidos: [],
        etiquetas: [],
      });
      await load();
      flash('Ficha tecnica creada en MongoDB.');
    } catch (err) {
      setError(err.message.includes('JSON') ? 'JSON invalido.' : err.message);
    }
  }

  async function eliminarSpecs() {
    try {
      await api.eliminarSpecs(id);
      await load();
      flash('Ficha tecnica eliminada de MongoDB.');
    } catch (err) {
      setError(err.message);
    }
  }

  async function eliminarProducto() {
    setError('');
    try {
      await api.eliminarProducto(id);
      flash('Producto eliminado.');
    } catch (err) {
      setError(err.message);
    }
  }

  if (loading) return <p className="muted">Cargando producto...</p>;
  if (error && !data) return <div className="alert error">{error}</div>;
  if (!data) return null;

  const { producto, historial, especificaciones } = data;

  return (
    <section>
      <div className="section-head">
        <h2>{producto.NOMBRE}</h2>
        <Link className="btn btn-ghost" to="/productos">Volver</Link>
      </div>

      {message && <div className="alert success">{message}</div>}
      {error && <div className="alert error">{error}</div>}

      <div className="grid-2">
        <div className="card">
          <h3>Datos (Oracle)</h3>
          <p className="muted">{producto.DESCRIPCION}</p>
          <dl className="kv">
            <dt>ID</dt><dd>{producto.ID_PRODUCTO}</dd>
            <dt>Categoria</dt><dd>{producto.CATEGORIA}</dd>
            <dt>Estado producto</dt><dd>{producto.ESTADO_PRODUCTO}</dd>
            <dt>Estado venta</dt><dd>{producto.ESTADO_VENTA}</dd>
            <dt>Vendedor</dt><dd>{producto.VENDEDOR}</dd>
            <dt>Precio actual</dt>
            <dd className="price">${Number(producto.PRECIO).toLocaleString('es-CL')}</dd>
          </dl>

          <button className="btn btn-danger" onClick={eliminarProducto}>
            Intentar eliminar (trigger)
          </button>
          <p className="hint">
            El trigger TRG_PREVENIR_BORRADO_PRODUCTOS bloquea el DELETE fisico.
          </p>
        </div>

        <div className="card">
          <h3>Actualizar precio</h3>
          <p className="muted">
            Usa PKG_GESTION_PRODUCTOS.sp_actualizar_precio_producto y dispara la auditoria.
          </p>
          <form onSubmit={actualizarPrecio} className="form-inline">
            <input
              type="number"
              placeholder="Nuevo precio"
              value={nuevoPrecio}
              onChange={(e) => {
                setNuevoPrecio(e.target.value);
                setVariacion(null);
              }}
              onBlur={previsualizarVariacion}
            />
            <button className="btn btn-primary" type="submit">Actualizar</button>
          </form>
          {variacion !== null && (
            <p className="muted">
              Variacion calculada por la funcion: <strong>{variacion}%</strong>
            </p>
          )}
        </div>
      </div>

      <div className="card">
        <h3>Historial de precios (auditoria automatica)</h3>
        {historial.length === 0 ? (
          <p className="muted">Sin cambios de precio registrados.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Anterior</th>
                  <th>Nuevo</th>
                  <th>Variacion %</th>
                  <th>Fecha</th>
                </tr>
              </thead>
              <tbody>
                {historial.map((h) => (
                  <tr key={h.ID_HISTORIAL}>
                    <td>${Number(h.PRECIO_ANTERIOR).toLocaleString('es-CL')}</td>
                    <td>${Number(h.PRECIO_NUEVO).toLocaleString('es-CL')}</td>
                    <td>{h.PORCENTAJE_VARIACION}%</td>
                    <td>{h.FECHA_CAMBIO}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="card">
        <h3>Ficha tecnica (MongoDB)</h3>

        {!especificaciones ? (
          <form onSubmit={crearSpecs} className="form-col">
            <p className="muted">Este producto no tiene ficha tecnica. Crea una:</p>
            <label>Categoria</label>
            <input
              value={nuevaCategoria}
              onChange={(e) => setNuevaCategoria(e.target.value)}
              placeholder="Ej: Tecnologia y Computacion"
            />
            <label>Especificaciones (JSON)</label>
            <textarea
              rows={6}
              value={nuevaSpecsJson}
              onChange={(e) => setNuevaSpecsJson(e.target.value)}
            />
            <button className="btn btn-primary" type="submit">Crear ficha</button>
          </form>
        ) : (
          <>
            <p><strong>Categoria:</strong> {especificaciones.categoria}</p>

            <form onSubmit={guardarSpecs} className="form-col">
              <label>Especificaciones (JSON, se guarda con $set)</label>
              <textarea rows={8} value={specsJson} onChange={(e) => setSpecsJson(e.target.value)} />
              <label>Estado detalle (JSON)</label>
              <textarea rows={4} value={estadoJson} onChange={(e) => setEstadoJson(e.target.value)} />
              <button className="btn btn-primary" type="submit">Guardar especificaciones</button>
            </form>

            <div className="grid-2 spacer">
              <div>
                <h4>Accesorios ({especificaciones.accesorios_incluidos?.length || 0})</h4>
                <ul className="tag-list">
                  {(especificaciones.accesorios_incluidos || []).map((a) => (
                    <li key={a}>
                      {a}
                      <button className="x" onClick={() => quitar('accesorios_incluidos', a)}>x</button>
                    </li>
                  ))}
                </ul>
                <div className="form-inline">
                  <input
                    value={accesorio}
                    onChange={(e) => setAccesorio(e.target.value)}
                    placeholder="Nuevo accesorio"
                  />
                  <button className="btn" onClick={() => agregar('accesorios_incluidos', accesorio, setAccesorio)}>
                    Agregar
                  </button>
                </div>
              </div>

              <div>
                <h4>Etiquetas ({especificaciones.etiquetas?.length || 0})</h4>
                <ul className="tag-list">
                  {(especificaciones.etiquetas || []).map((t) => (
                    <li key={t}>
                      {t}
                      <button className="x" onClick={() => quitar('etiquetas', t)}>x</button>
                    </li>
                  ))}
                </ul>
                <div className="form-inline">
                  <input
                    value={etiqueta}
                    onChange={(e) => setEtiqueta(e.target.value)}
                    placeholder="Nueva etiqueta"
                  />
                  <button className="btn" onClick={() => agregar('etiquetas', etiqueta, setEtiqueta)}>
                    Agregar
                  </button>
                </div>
              </div>
            </div>

            <button className="btn btn-danger spacer" onClick={eliminarSpecs}>
              Eliminar ficha tecnica
            </button>
          </>
        )}
      </div>
    </section>
  );
}
