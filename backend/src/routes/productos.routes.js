import { Router } from 'express';
import { withConnection, oracledb } from '../db/oracle.js';
import { specsCollection } from '../db/mongo.js';

const router = Router();

const PRODUCT_SELECT = `
  SELECT p.ID_PRODUCTO, p.NOMBRE, p.DESCRIPCION, p.PRECIO,
         c.NOMBRE  AS CATEGORIA,
         ep.NOMBRE AS ESTADO_PRODUCTO,
         ev.NOMBRE AS ESTADO_VENTA,
         p.ID_ESTADO_VENTA,
         u.PNOMBRE || ' ' || u.PAPELLIDO AS VENDEDOR,
         TO_CHAR(p.FECHA_PUBLICACION, 'YYYY-MM-DD') AS FECHA_PUBLICACION
    FROM PRODUCTO p
    JOIN CATEGORIA c        ON c.ID_CATEGORIA = p.ID_CATEGORIA
    JOIN ESTADO_PRODUCTO ep ON ep.ID_ESTADO_PRODUCTO = p.ID_ESTADO_PRODUCTO
    JOIN ESTADO_VENTA ev    ON ev.ID_ESTADO_VENTA = p.ID_ESTADO_VENTA
    JOIN USUARIO u          ON u.ID_USUARIO = p.ID_USUARIO_VENDEDOR
`;

// GET /api/productos
router.get('/', async (_req, res, next) => {
  try {
    const rows = await withConnection(async (conn) => {
      const result = await conn.execute(
        `${PRODUCT_SELECT} ORDER BY p.ID_PRODUCTO`,
        {},
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      return result.rows;
    });
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// GET /api/productos/variacion?anterior=100&nuevo=120
// Usa la funcion del paquete PKG_GESTION_PRODUCTOS.
router.get('/variacion', async (req, res, next) => {
  try {
    const anterior = Number(req.query.anterior);
    const nuevo = Number(req.query.nuevo);
    if (Number.isNaN(anterior) || Number.isNaN(nuevo)) {
      return res.status(400).json({ error: 'Parametros anterior y nuevo requeridos.' });
    }

    const variacion = await withConnection(async (conn) => {
      const result = await conn.execute(
        `SELECT PKG_GESTION_PRODUCTOS.fn_calcular_variacion(:anterior, :nuevo) AS VARIACION
           FROM DUAL`,
        { anterior, nuevo },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      return result.rows[0].VARIACION;
    });

    res.json({ variacion });
  } catch (err) {
    next(err);
  }
});

// GET /api/productos/:id  (Oracle + ficha tecnica de MongoDB)
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const producto = await withConnection(async (conn) => {
      const result = await conn.execute(
        `${PRODUCT_SELECT} WHERE p.ID_PRODUCTO = :id`,
        { id },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      return result.rows[0] || null;
    });

    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado.' });
    }

    const historial = await withConnection(async (conn) => {
      const result = await conn.execute(
        `SELECT ID_HISTORIAL, PRECIO_ANTERIOR, PRECIO_NUEVO, PORCENTAJE_VARIACION,
                TO_CHAR(FECHA_CAMBIO, 'YYYY-MM-DD HH24:MI') AS FECHA_CAMBIO
           FROM HISTORIAL_PRECIO_PRODUCTO
          WHERE ID_PRODUCTO = :id
          ORDER BY ID_HISTORIAL DESC`,
        { id },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      return result.rows;
    });

    const especificaciones = await specsCollection().findOne(
      { id_producto: id },
      { projection: { _id: 0 } }
    );

    res.json({ producto, historial, especificaciones });
  } catch (err) {
    next(err);
  }
});

// PUT /api/productos/:id/precio  -> usa PKG_GESTION_PRODUCTOS y dispara la auditoria
router.put('/:id/precio', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const precio = Number(req.body?.precio);
    if (Number.isNaN(precio) || precio < 0) {
      return res.status(400).json({ error: 'Precio invalido.' });
    }

    await withConnection(async (conn) => {
      await conn.execute(
        `BEGIN PKG_GESTION_PRODUCTOS.sp_actualizar_precio_producto(:id, :precio); END;`,
        { id, precio },
        { autoCommit: true }
      );
    });

    res.json({ ok: true, id, precio });
  } catch (err) {
    next(err);
  }
});

// GET /api/productos/:id/historial
router.get('/:id/historial', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const rows = await withConnection(async (conn) => {
      const result = await conn.execute(
        `SELECT ID_HISTORIAL, PRECIO_ANTERIOR, PRECIO_NUEVO, PORCENTAJE_VARIACION,
                TO_CHAR(FECHA_CAMBIO, 'YYYY-MM-DD HH24:MI') AS FECHA_CAMBIO
           FROM HISTORIAL_PRECIO_PRODUCTO
          WHERE ID_PRODUCTO = :id
          ORDER BY ID_HISTORIAL DESC`,
        { id },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      return result.rows;
    });
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/productos/:id  -> el trigger TRG_PREVENIR_BORRADO lo impide
router.delete('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    try {
      await withConnection(async (conn) => {
        await conn.execute(
          `DELETE FROM PRODUCTO WHERE ID_PRODUCTO = :id`,
          { id },
          { autoCommit: true }
        );
      });
    } catch (err) {
      if (/ORA-20005/.test(err.message)) {
        return res.status(409).json({
          error:
            'Los productos no pueden eliminarse fisicamente (TRG_PREVENIR_BORRADO_PRODUCTOS). Cambia su estado a Pausado o Cancelado.',
        });
      }
      throw err;
    }
    res.json({ ok: true, mensaje: 'Producto eliminado.' });
  } catch (err) {
    next(err);
  }
});

export default router;
