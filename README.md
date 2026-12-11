# ChileRemates — Aplicación Full Stack

Integración de la base de datos del proyecto (Oracle PL/SQL + MongoDB) en una
aplicación Full Stack monolítica: **React + Vite** (frontend) y **Node/Express**
(backend), consumiendo Oracle (`oracledb`) y MongoDB (`mongodb`).

## Estructura

```
taller-datos/
├── database/
│   ├── oracle/
│   │   ├── 01_schema.sql          # tablas + inserts (original)
│   │   ├── 02_plsql.sql           # funcion, paquete y triggers (originales)
│   │   ├── 03_auth.sql            # credenciales, INTENTO_LOGIN, trigger de bloqueo, secuencias
│   │   └── 04_app_objects.sql     # sp_registrar_oferta, fn_top3_pujas, sp_cerrar_subastas_vencidas
│   └── mongodb/seed.mongodb.js    # coleccion especificaciones_producto
├── backend/                       # API REST (Express)
└── frontend/                      # SPA (React + Vite)
```

## Requisitos

- Oracle Database (19c/21c/23c) o Oracle XE/Free.
- MongoDB Atlas (o local).
- Node.js 18+ (probado con 24).

## 1. Base de datos Oracle

Ejecuta en orden con SQL Developer / SQLcl:

```
01_schema.sql
02_plsql.sql
03_auth.sql
04_app_objects.sql
```

> `01_schema.sql` contiene `DROP TABLE` al inicio; ejecútalo primero en un esquema limpio.

## 2. MongoDB

Ejecuta `database/mongodb/seed.mongodb.js` desde MongoDB for VS Code o `mongosh`.

## 3. Backend

```bash
cd backend
cp .env.example .env      # edita credenciales Oracle y Mongo
npm install
npm run seed:users        # asigna email + password "123456" a los usuarios base
npm run dev               # http://localhost:4000
```

## 4. Frontend

```bash
cd frontend
npm install
npm run dev               # http://localhost:5173
```

El frontend hace proxy de `/api` hacia `http://localhost:4000`.

### Usuarios de prueba

| Email | Contraseña |
|---|---|
| ignacio@chileremates.cl | 123456 |
| camila@chileremates.cl | 123456 |
| rodrigo@chileremates.cl | 123456 |
| daniela@chileremates.cl | 123456 |

## Objetos de BD y su uso en la app

| Objeto | Dónde se usa |
|---|---|
| `fn_obtener_comision_plataforma` | Cierre de subastas / comisión en transacciones |
| `PKG_GESTION_PRODUCTOS.sp_actualizar_precio_producto` | `PUT /api/productos/:id/precio` (pantalla detalle de producto) |
| `PKG_GESTION_PRODUCTOS.fn_calcular_variacion` | `GET /api/productos/variacion` (preview del cambio de precio) |
| `TRG_AUDITORIA_PRECIOS` | Se dispara al actualizar precio; se ve en "Historial de precios" |
| `TRG_PREVENIR_BORRADO_PRODUCTOS` | Botón "Intentar eliminar" muestra el bloqueo `ORA-20005` |
| `sp_registrar_oferta` | `POST /api/subastas/:id/ofertas` (botón Ofertar) |
| `fn_top3_pujas` | `GET /api/subastas/:id` → panel "TOP 3 pujas" |
| `sp_cerrar_subastas_vencidas` | Botón "Cerrar subastas vencidas" |
| `TRG_BLOQUEO_CUENTA` | Login: 3 intentos fallidos bloquean la cuenta |
| Mongo `especificaciones_producto` | CRUD de ficha técnica en el detalle de producto |

## Endpoints principales

```
POST /api/auth/login
GET  /api/productos
GET  /api/productos/:id
PUT  /api/productos/:id/precio
GET  /api/productos/variacion?anterior=&nuevo=
DELETE /api/productos/:id
GET  /api/subastas
GET  /api/subastas/:id
GET  /api/subastas/:id/top3
POST /api/subastas/:id/ofertas
POST /api/subastas/cerrar-vencidas
GET  /api/transacciones
GET  /api/specs/:idProducto
POST /api/specs/:idProducto
PUT  /api/specs/:idProducto
DELETE /api/specs/:idProducto
POST/DELETE /api/specs/:idProducto/accesorios
POST/DELETE /api/specs/:idProducto/etiquetas
```
