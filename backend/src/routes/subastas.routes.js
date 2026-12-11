import { Router } from 'express';
import { withConnection, oracledb } from '../db/oracle.js';

const router = Router();

const AUCTION_SELECT = `
  SELECT s.ID_SUBASTA, s.NOMBRE, s.DESCRIPCION, s.PRECIO_MINIMO,
         TO_CHAR(s.FECHA_PUBLICACION, 'YYYY-MM-DD') AS FECHA_PUBLICACION,
         TO_CHAR(s.FECHA_FINALIZACION, 'YYYY-MM-DD') AS FECHA_FINALIZACION,
         s.ID_ESTADO_VENTA,
         ev.NOMBRE AS ESTADO,
         p.ID_PRODUCTO,
         p.NOMBRE  AS PRODUCTO,
         u.PNOMBRE || ' ' || u.PAPELLIDO AS VENDEDOR,
         (SELECT COUNT(*) FROM OFERTA o WHERE o.ID_SUBASTA = s.ID_SUBASTA) AS OFERTAS
    FROM SUBASTA s
    JOIN ESTADO_VENTA ev ON ev.ID_ESTADO_VENTA = s.ID_ESTADO_VENTA
    JOIN PRODUCTO p      ON p.ID_PRODUCTO = s.ID_PRODUCTO
    JOIN USUARIO u       ON u.ID_USUARIO = s.ID_USUARIO
`;

async function getTop3(conn, idSubasta) {
  const result = await conn.execute(
    `BEGIN :cursor := fn_top3_pujas(:idSubasta); END;`,
    { cursor: { dir: oracledb.BIND_OUT, type: oracledb.CURSOR }, idSubasta },
    { outFormat: oracledb.OUT_FORMAT_OBJECT }
  );
  const resultSet = result.outBinds.cursor;
  const rows = await resultSet.getRows();
  await resultSet.close();
  return rows;
}

// GET /api/subastas
router.get('/', async (_req, res, next) => {
  try {
    const rows = await withConnection(async (conn) => {
      const result = await conn.execute(
        `${AUCTION_SELECT} ORDER BY s.ID_SUBASTA`,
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

// POST /api/subastas/cerrar-vencidas  -> usa sp_cerrar_subastas_vencidas
router.post('/cerrar-vencidas', async (_req, res, next) => {
  try {
    const resultado = await withConnection(async (conn) => {
      const result = await conn.execute(
        `BEGIN sp_cerrar_subastas_vencidas(:cerradas, :canceladas); END;`,
        {
          cerradas: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
          canceladas: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        }
      );
      return result.outBinds;
    });
    res.json({
      cerradas: resultado.cerradas,
      canceladas: resultado.canceladas,
      mensaje: `Subastas cerradas: ${resultado.cerradas}. Subastas desiertas: ${resultado.canceladas}.`,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/subastas/:id
router.get('/:id', async (req, res, next) => {
  try {
    const id = Number(req.params.id);

    const data = await withConnection(async (conn) => {
      const subastaResult = await conn.execute(
        `${AUCTION_SELECT} WHERE s.ID_SUBASTA = :id`,
        { id },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      const subasta = subastaResult.rows[0] || null;
      if (!subasta) return { subasta: null };

      const ofertasResult = await conn.execute(
        `SELECT o.ID_OFERTA, o.MONTO,
                TO_CHAR(o.FECHA_OFERTA, 'YYYY-MM-DD HH24:MI:SS') AS FECHA_OFERTA,
                o.COMENTARIO,
                u.PNOMBRE || ' ' || u.PAPELLIDO AS POSTOR
           FROM OFERTA o
           JOIN USUARIO u ON u.ID_USUARIO = o.ID_USUARIO
          WHERE o.ID_SUBASTA = :id
          ORDER BY o.MONTO DESC, o.FECHA_OFERTA ASC`,
        { id },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      const top3 = await getTop3(conn, id);

      return { subasta, ofertas: ofertasResult.rows, top3 };
    });

    if (!data.subasta) {
      return res.status(404).json({ error: 'Subasta no encontrada.' });
    }

    res.json(data);
  } catch (err) {
    next(err);
  }
});

// GET /api/subastas/:id/top3  -> usa fn_top3_pujas
router.get('/:id/top3', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const rows = await withConnection((conn) => getTop3(conn, id));
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/subastas/:id/ofertas -> usa sp_registrar_oferta
router.post('/:id/ofertas', async (req, res, next) => {
  try {
    const idSubasta = Number(req.params.id);
    const idUsuario = req.user.id;
    const monto = Number(req.body?.monto);
    const comentario = req.body?.comentario || null;

    if (Number.isNaN(monto) || monto <= 0) {
      return res.status(400).json({ error: 'El monto debe ser mayor a 0.' });
    }

    const idOferta = await withConnection(async (conn) => {
      const result = await conn.execute(
        `BEGIN sp_registrar_oferta(:idSubasta, :idUsuario, :monto, :comentario, :idOferta); END;`,
        {
          idSubasta,
          idUsuario,
          monto,
          comentario: { val: comentario, type: oracledb.STRING },
          idOferta: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        },
        { autoCommit: true }
      );
      return result.outBinds.idOferta;
    });

    res.status(201).json({ ok: true, idOferta, idSubasta, monto });
  } catch (err) {
    next(err);
  }
});

export default router;
