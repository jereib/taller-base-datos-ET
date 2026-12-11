import { Router } from 'express';
import { withConnection, oracledb } from '../db/oracle.js';

const router = Router();

// GET /api/transacciones
router.get('/', async (_req, res, next) => {
  try {
    const rows = await withConnection(async (conn) => {
      const result = await conn.execute(
        `SELECT t.ID_TRANSACCION,
                t.ID_SUBASTA,
                p.NOMBRE AS PRODUCTO,
                t.MONTO_FINAL,
                t.COMISION_PLATAFORMA,
                (t.MONTO_FINAL - t.COMISION_PLATAFORMA) AS MONTO_VENDEDOR,
                ug.PNOMBRE || ' ' || ug.PAPELLIDO AS GANADOR,
                uv.PNOMBRE || ' ' || uv.PAPELLIDO AS VENDEDOR,
                TO_CHAR(t.FECHA_CIERRE, 'YYYY-MM-DD') AS FECHA_CIERRE
           FROM TRANSACCION_SUBASTA t
           JOIN PRODUCTO p          ON p.ID_PRODUCTO = t.ID_PRODUCTO
           JOIN USUARIO ug          ON ug.ID_USUARIO = t.ID_USUARIO_GANADOR
           JOIN USUARIO uv          ON uv.ID_USUARIO = t.ID_USUARIO_VENDEDOR
          ORDER BY t.ID_TRANSACCION DESC`,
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

// GET /api/transacciones/comision -> usa fn_obtener_comision_plataforma
router.get('/comision', async (_req, res, next) => {
  try {
    const comision = await withConnection(async (conn) => {
      const result = await conn.execute(
        `SELECT fn_obtener_comision_plataforma() AS COMISION FROM DUAL`,
        {},
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      return result.rows[0].COMISION;
    });
    res.json({ comision });
  } catch (err) {
    next(err);
  }
});

export default router;
