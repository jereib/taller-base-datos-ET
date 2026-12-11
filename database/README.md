# Base de datos

## Oracle — orden de ejecución

Ejecutar en Oracle SQL Developer / SQLcl **en este orden**:

0. `oracle/00_crear_usuario.sql` — (opcional, como SYS) crea el usuario `usuarioProyectoSemestral` / `123456`. Conéctate con ese usuario para los siguientes scripts.
1. `oracle/01_schema.sql` — tablas, constraints e inserts base (script original).
2. `oracle/02_plsql.sql` — función de comisión, paquete de productos y triggers originales.
3. `oracle/03_auth.sql` — credenciales, tabla `INTENTO_LOGIN`, trigger de bloqueo y secuencias.
4. `oracle/04_app_objects.sql` — `sp_registrar_oferta`, `fn_top3_pujas`, `sp_cerrar_subastas_vencidas`.

> La carpeta `oracle/referencia_original/` conserva los scripts originales del repositorio para consulta.

### Credenciales de prueba

Los usuarios se cargan con el script del backend (ver más abajo), que asigna email y
hash de contraseña `123456` a los usuarios existentes:

| Email | Contraseña |
|---|---|
| ignacio@chileremates.cl | 123456 |
| camila@chileremates.cl | 123456 |
| rodrigo@chileremates.cl | 123456 |
| daniela@chileremates.cl | 123456 |

### Comportamientos que la app demuestra

- **Trigger de bloqueo:** tras 3 logins fallidos consecutivos la cuenta queda bloqueada (`CUENTA_BLOQUEADA = 1`). Un login exitoso reinicia el contador.
- **Trigger de auditoría:** cada `UPDATE` de `PRODUCTO.PRECIO` registra en `HISTORIAL_PRECIO_PRODUCTO`.
- **Trigger de borrado:** eliminar un producto lanza `ORA-20005`; la app lo muestra y ofrece cambiar estado.

## MongoDB

- Base: `chileremates_nosql`, colección `especificaciones_producto`.
- Cargar `mongodb/seed.mongodb.js` desde MongoDB for VS Code (o mongosh) una sola vez.
