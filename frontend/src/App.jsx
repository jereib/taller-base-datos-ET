import { useState } from 'react';
import { Routes, Route, NavLink, Navigate } from 'react-router-dom';
import Login from './pages/Login.jsx';
import Productos from './pages/Productos.jsx';
import ProductoDetalle from './pages/ProductoDetalle.jsx';
import Subastas from './pages/Subastas.jsx';
import SubastaDetalle from './pages/SubastaDetalle.jsx';
import Transacciones from './pages/Transacciones.jsx';

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(() => {
    const raw = localStorage.getItem('user');
    return raw ? JSON.parse(raw) : null;
  });

  function handleLogin(data) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setToken(data.token);
    setUser(data.user);
  }

  function handleLogout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setToken(null);
    setUser(null);
  }

  if (!token) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">ChileRemates</div>
        <nav>
          <NavLink to="/productos">Productos</NavLink>
          <NavLink to="/subastas">Subastas</NavLink>
          <NavLink to="/transacciones">Transacciones</NavLink>
        </nav>
        <div className="session">
          <span>{user?.nombre || user?.email}</span>
          <button className="btn btn-ghost" onClick={handleLogout}>
            Salir
          </button>
        </div>
      </header>

      <main className="content">
        <Routes>
          <Route path="/" element={<Navigate to="/productos" replace />} />
          <Route path="/productos" element={<Productos />} />
          <Route path="/productos/:id" element={<ProductoDetalle />} />
          <Route path="/subastas" element={<Subastas />} />
          <Route path="/subastas/:id" element={<SubastaDetalle />} />
          <Route path="/transacciones" element={<Transacciones />} />
          <Route path="*" element={<Navigate to="/productos" replace />} />
        </Routes>
      </main>
    </div>
  );
}
