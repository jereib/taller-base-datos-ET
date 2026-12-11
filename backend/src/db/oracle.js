import oracledb from 'oracledb';
import { env } from '../config/env.js';

let pool;

export async function initOracle() {
  oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;
  pool = await oracledb.createPool({
    user: env.oracle.user,
    password: env.oracle.password,
    connectString: env.oracle.connectString,
    poolMin: env.oracle.poolMin,
    poolMax: env.oracle.poolMax,
  });
  return pool;
}

export function getPool() {
  if (!pool) throw new Error('El pool de Oracle no fue inicializado.');
  return pool;
}

export async function withConnection(fn) {
  const conn = await getPool().getConnection();
  try {
    return await fn(conn);
  } finally {
    await conn.close();
  }
}

export { oracledb };
