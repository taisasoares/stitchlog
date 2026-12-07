import { Pool } from 'pg';
import { loadDatabaseUrl } from './config';

export const pool = new Pool({
  connectionString: loadDatabaseUrl(),
});

pool.on('error', (error) => {
  console.error('Conexão ociosa com o banco falhou:', error.message);
});
