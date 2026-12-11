import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { withConnection, oracledb } from '../db/oracle.js';
import { env } from '../config/env.js';

const router = Router();

async function findUserByEmail(email) {
  return withConnection(async (conn) => {
    const result = await conn.execute(
      `SELECT ID_USUARIO, EMAIL, PASSWORD_HASH, CUENTA_BLOQUEADA,
              PNOMBRE, PAPELLIDO
         FROM USUARIO
        WHERE EMAIL = :email`,
      { email },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return result.rows[0] || null;
  });
}

async function logAttempt(idUsuario, exitoso) {
  await withConnection(async (conn) => {
    await conn.execute(
      `INSERT INTO INTENTO_LOGIN (ID_USUARIO, EXITOSO) VALUES (:idUsuario, :exitoso)`,
      { idUsuario, exitoso: exitoso ? 1 : 0 },
      { autoCommit: true }
    );
  });
}

async function isBlocked(idUsuario) {
  return withConnection(async (conn) => {
    const result = await conn.execute(
      `SELECT CUENTA_BLOQUEADA FROM USUARIO WHERE ID_USUARIO = :idUsuario`,
      { idUsuario },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    return result.rows[0]?.CUENTA_BLOQUEADA === 1;
  });
}

router.post('/login', async (req, res, next) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email y contrasena son obligatorios.' });
    }

    const user = await findUserByEmail(email);
    if (!user) {
      return res.status(401).json({ error: 'Credenciales invalidas.' });
    }

    if (user.CUENTA_BLOQUEADA === 1) {
      return res.status(423).json({
        error: 'Cuenta bloqueada por 3 intentos fallidos. Contacta al administrador.',
      });
    }

    const passwordOk = await bcrypt.compare(password, user.PASSWORD_HASH || '');

    // El trigger TRG_BLOQUEO_CUENTA decide si se bloquea la cuenta.
    await logAttempt(user.ID_USUARIO, passwordOk);

    if (!passwordOk) {
      const blocked = await isBlocked(user.ID_USUARIO);
      return res.status(blocked ? 423 : 401).json({
        error: blocked
          ? 'Cuenta bloqueada por 3 intentos fallidos. Contacta al administrador.'
          : 'Credenciales invalidas.',
      });
    }

    const nombre = `${user.PNOMBRE} ${user.PAPELLIDO}`.trim();
    const token = jwt.sign(
      { id: user.ID_USUARIO, email: user.EMAIL, nombre },
      env.jwtSecret,
      { expiresIn: '8h' }
    );

    res.json({ token, user: { id: user.ID_USUARIO, email: user.EMAIL, nombre } });
  } catch (err) {
    next(err);
  }
});

router.get('/me', async (req, res) => {
  res.json({ user: req.user });
});

// Desbloqueo manual de una cuenta (accion administrativa)
router.post('/desbloquear/:id', async (req, res, next) => {
  try {
    const idUsuario = Number(req.params.id);
    await withConnection(async (conn) => {
      await conn.execute(
        `UPDATE USUARIO
            SET CUENTA_BLOQUEADA = 0, INTENTOS_FALLIDOS = 0
          WHERE ID_USUARIO = :idUsuario`,
        { idUsuario },
        { autoCommit: true }
      );
    });
    res.json({ ok: true, mensaje: `Cuenta ${idUsuario} desbloqueada.` });
  } catch (err) {
    next(err);
  }
});

export default router;
