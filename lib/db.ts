import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

let cachedSql: NeonQueryFunction<false, false> | null = null;

/**
 * Obtiene la instancia singleton del cliente de Neon.
 * Se inicializa de forma perezosa (en tiempo de ejecución, no de importación)
 * para evitar que `next build` falle si DATABASE_URL no está presente en build-time.
 */
export function getDb(): NeonQueryFunction<false, false> {
  if (cachedSql) {
    return cachedSql;
  }

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('La variable de entorno DATABASE_URL no está definida en tiempo de ejecución.');
  }

  cachedSql = neon(databaseUrl);
  return cachedSql;
}

/**
 * Wrapper compatible con template tags (`sql\`SELECT ...\``) que delega
 * la inicialización a `getDb()` únicamente cuando se ejecuta una consulta.
 */
export const sql: NeonQueryFunction<false, false> = new Proxy(
  ((...args: Parameters<NeonQueryFunction<false, false>>) => {
    return getDb()(...args);
  }) as NeonQueryFunction<false, false>,
  {
    get(_target, prop, receiver) {
      const client = getDb();
      const value = Reflect.get(client, prop, receiver);
      return typeof value === 'function' ? value.bind(client) : value;
    },
  }
);