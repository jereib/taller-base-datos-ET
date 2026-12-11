import { Router } from 'express';
import { specsCollection } from '../db/mongo.js';

const router = Router();

function parseId(req) {
  return Number(req.params.idProducto);
}

// GET /api/specs/:idProducto
router.get('/:idProducto', async (req, res, next) => {
  try {
    const idProducto = parseId(req);
    const doc = await specsCollection().findOne(
      { id_producto: idProducto },
      { projection: { _id: 0 } }
    );
    res.json(doc);
  } catch (err) {
    next(err);
  }
});

// POST /api/specs/:idProducto  (CREATE)
router.post('/:idProducto', async (req, res, next) => {
  try {
    const idProducto = parseId(req);
    const existe = await specsCollection().findOne({ id_producto: idProducto });
    if (existe) {
      return res.status(409).json({ error: 'Ya existe una ficha tecnica para este producto.' });
    }

    const doc = {
      id_producto: idProducto,
      categoria: req.body?.categoria || 'Sin categoria',
      especificaciones: req.body?.especificaciones || {},
      estado_detalle: req.body?.estado_detalle || {},
      accesorios_incluidos: req.body?.accesorios_incluidos || [],
      etiquetas: req.body?.etiquetas || [],
    };

    await specsCollection().insertOne(doc);
    res.status(201).json({ ok: true, ...doc });
  } catch (err) {
    next(err);
  }
});

// PUT /api/specs/:idProducto  (UPDATE con $set)
router.put('/:idProducto', async (req, res, next) => {
  try {
    const idProducto = parseId(req);
    const { categoria, especificaciones, estado_detalle } = req.body || {};

    const set = {};
    if (categoria !== undefined) set.categoria = categoria;
    if (especificaciones !== undefined) set.especificaciones = especificaciones;
    if (estado_detalle !== undefined) set.estado_detalle = estado_detalle;

    if (Object.keys(set).length === 0) {
      return res.status(400).json({ error: 'No se enviaron campos para actualizar.' });
    }

    const result = await specsCollection().updateOne(
      { id_producto: idProducto },
      { $set: set }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Ficha tecnica no encontrada.' });
    }

    res.json({ ok: true, modificados: result.modifiedCount });
  } catch (err) {
    next(err);
  }
});

// POST /api/specs/:idProducto/accesorios  (UPDATE con $push)
// DELETE /api/specs/:idProducto/accesorios (UPDATE con $pull)
router.post('/:idProducto/:campo', async (req, res, next) => {
  try {
    const idProducto = parseId(req);
    const campo = req.params.campo;
    const valor = req.body?.valor;

    if (!['accesorios_incluidos', 'etiquetas'].includes(campo)) {
      return res.status(400).json({ error: 'Campo no permitido.' });
    }
    if (!valor) {
      return res.status(400).json({ error: 'Debes enviar un valor.' });
    }

    const result = await specsCollection().updateOne(
      { id_producto: idProducto },
      { $push: { [campo]: valor } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Ficha tecnica no encontrada.' });
    }
    res.json({ ok: true, mensaje: `Agregado a ${campo}.` });
  } catch (err) {
    next(err);
  }
});

router.delete('/:idProducto/:campo', async (req, res, next) => {
  try {
    const idProducto = parseId(req);
    const campo = req.params.campo;
    const valor = req.body?.valor;

    if (!['accesorios_incluidos', 'etiquetas'].includes(campo)) {
      return res.status(400).json({ error: 'Campo no permitido.' });
    }

    const result = await specsCollection().updateOne(
      { id_producto: idProducto },
      { $pull: { [campo]: valor } }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({ error: 'Ficha tecnica no encontrada.' });
    }
    res.json({ ok: true, mensaje: `Eliminado de ${campo}.` });
  } catch (err) {
    next(err);
  }
});

// DELETE /api/specs/:idProducto  (DELETE del documento)
router.delete('/:idProducto', async (req, res, next) => {
  try {
    const idProducto = parseId(req);
    const result = await specsCollection().deleteOne({ id_producto: idProducto });
    if (result.deletedCount === 0) {
      return res.status(404).json({ error: 'Ficha tecnica no encontrada.' });
    }
    res.json({ ok: true, mensaje: 'Ficha tecnica eliminada.' });
  } catch (err) {
    next(err);
  }
});

export default router;
