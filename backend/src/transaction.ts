import type { Pool, PoolClient } from 'pg';
import { pool } from './db';

export async function withTransaction<T>(
  work: (client: PoolClient) => Promise<T>,
  source: Pick<Pool, 'connect'> = pool,
): Promise<T> {
  const client = await source.connect();
  let broken = false;
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    try {
      await client.query('ROLLBACK');
    } catch {
      broken = true;
    }
    throw error;
  } finally {
    client.release(broken);
  }
}
