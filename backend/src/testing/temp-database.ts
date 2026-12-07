import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { Client } from 'pg';

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

export const requiresDatabase = {
  skip: testDatabaseUrl ? false : 'defina TEST_DATABASE_URL para rodar contra o PostgreSQL',
};

export async function createTempDatabase(prefix: string): Promise<() => Promise<void>> {
  const name = `stitchlog_${prefix}_${randomBytes(6).toString('hex')}`;
  const url = new URL(testDatabaseUrl!);
  url.pathname = `/${name}`;

  const admin = new Client({ connectionString: testDatabaseUrl });
  await admin.connect();
  const drop = async () => {
    for (let attempt = 0; attempt < 100; attempt += 1) {
      const { rowCount } = await admin.query(
        'SELECT 1 FROM pg_stat_activity WHERE datname = $1',
        [name],
      );
      if (!rowCount) break;
      await setTimeout(20);
    }
    await admin.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
    await admin.end();
  };

  try {
    await admin.query(`CREATE DATABASE ${name}`);
    process.env.DATABASE_URL = url.toString();
    execFileSync(process.execPath, [require.resolve('tsx/cli'), 'migrate.ts'], {
      cwd: path.resolve(__dirname, '../..'),
      env: process.env,
      stdio: 'pipe',
    });
  } catch (error) {
    await drop();
    throw error;
  }
  return drop;
}
