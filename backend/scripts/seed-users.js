// Asigna email + hash de contrasena a los usuarios base (1..4).
// Uso: npm run seed:users
import bcrypt from 'bcryptjs';
import { initOracle, withConnection } from '../src/db/oracle.js';

const usuarios = [
  { id: 1, email: 'ignacio@chileremates.cl' },
  { id: 2, email: 'camila@chileremates.cl' },
  { id: 3, email: 'rodrigo@chileremates.cl' },
  { id: 4, email: 'daniela@chileremates.cl' },
];

const PASSWORD = '123456';

async function main() {
  await initOracle();
  const hash = await bcrypt.hash(PASSWORD, 10);

  await withConnection(async (conn) => {
    for (const u of usuarios) {
      await conn.execute(
        `UPDATE USUARIO
            SET EMAIL = :email,
                PASSWORD_HASH = :hash,
                CUENTA_BLOQUEADA = 0,
                INTENTOS_FALLIDOS = 0
          WHERE ID_USUARIO = :id`,
        { email: u.email, hash, id: u.id }
      );
    }
    await conn.commit();
  });

  console.log('Usuarios actualizados con contrasena:', PASSWORD);
  for (const u of usuarios) console.log(` - ${u.email}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('Error en seed:', err.message);
    process.exit(1);
  });
