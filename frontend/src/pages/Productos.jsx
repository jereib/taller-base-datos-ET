import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';

export default function Productos() {
  const [productos, setProductos] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .productos()
      .then(setProductos)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p className="muted">Cargando productos...</p>;
  if (error) return <div className="alert error">{error}</div>;

  return (
    <section>
      <div className="section-head">
        <h2>Productos</h2>
        <span className="badge">{productos.length} registros</span>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Producto</th>
              <th>Categoria</th>
              <th>Precio</th>
              <th>Estado</th>
              <th>Vendedor</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {productos.map((p) => (
              <tr key={p.ID_PRODUCTO}>
                <td>{p.ID_PRODUCTO}</td>
                <td>{p.NOMBRE}</td>
                <td>{p.CATEGORIA}</td>
                <td>${Number(p.PRECIO).toLocaleString('es-CL')}</td>
                <td>
                  <span className="badge">{p.ESTADO_VENTA}</span>
                </td>
                <td>{p.VENDEDOR}</td>
                <td>
                  <Link className="btn btn-ghost" to={`/productos/${p.ID_PRODUCTO}`}>
                    Ver
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
