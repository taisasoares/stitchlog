import { QueryResultRow } from 'pg';
import { pool } from '../db';
import { withTransaction } from '../transaction';
import { NamedItem } from './named-item';

interface NamedRow extends QueryResultRow {
  id: number;
  name: string;
}

export interface NamedWriteData {
  name: string;
}

export class NamedCatalogRepository<T extends NamedItem> {
  constructor(
    private readonly table: 'categories' | 'tags' | 'materials',
    private readonly Item: new (id: number, name: string) => T,
  ) {}

  async findAll(userId: number): Promise<T[]> {
    const result = await pool.query<NamedRow>(`
      SELECT id, name
      FROM ${this.table}
      WHERE user_id = $1
      ORDER BY position, LOWER(name), id;
    `, [userId]);

    return result.rows.map((row) => this.toEntity(row));
  }

  async findById(id: number, userId: number): Promise<T | null> {
    return this.findOne(`
      SELECT id, name
      FROM ${this.table}
      WHERE id = $1 AND user_id = $2
      LIMIT 1;
    `, [id, userId]);
  }

  async findByName(name: string, userId: number): Promise<T | null> {
    return this.findOne(`
      SELECT id, name
      FROM ${this.table}
      WHERE LOWER(name) = LOWER($1) AND user_id = $2
      LIMIT 1;
    `, [name, userId]);
  }

  async create(userId: number, data: NamedWriteData): Promise<T> {
    const result = await pool.query<NamedRow>(`
      INSERT INTO ${this.table} (user_id, name, position)
      SELECT $1::integer, $2::varchar, COALESCE(MAX(position), 0) + 1
      FROM ${this.table}
      WHERE user_id = $1::integer
      RETURNING id, name;
    `, [userId, data.name]);

    return this.toEntity(result.rows[0]);
  }

  async update(id: number, userId: number, data: NamedWriteData): Promise<T | null> {
    return this.findOne(`
      UPDATE ${this.table}
      SET name = $3
      WHERE id = $1 AND user_id = $2
      RETURNING id, name;
    `, [id, userId, data.name]);
  }

  async delete(id: number, userId: number): Promise<boolean> {
    const result = await pool.query(
      `DELETE FROM ${this.table} WHERE id = $1 AND user_id = $2;`,
      [id, userId],
    );
    return result.rowCount === 1;
  }

  async reorder(userId: number, ids: number[]): Promise<boolean> {
    return withTransaction(async (client) => {
      const { rows } = await client.query<{ id: number }>(
        `SELECT id FROM ${this.table} WHERE user_id = $1 ORDER BY id FOR NO KEY UPDATE;`,
        [userId],
      );
      const requested = new Set(ids);
      if (rows.length !== ids.length || !rows.every((row) => requested.has(row.id))) return false;

      await client.query(`
        UPDATE ${this.table} AS item
        SET position = ordered.position
        FROM unnest($2::integer[]) WITH ORDINALITY AS ordered(id, position)
        WHERE item.id = ordered.id AND item.user_id = $1;
      `, [userId, ids]);
      return true;
    });
  }

  protected toEntity(row: NamedRow): T {
    return new this.Item(row.id, row.name);
  }

  private async findOne(sql: string, values: unknown[]): Promise<T | null> {
    const result = await pool.query<NamedRow>(sql, values);
    const row = result.rows[0];
    return row ? this.toEntity(row) : null;
  }
}
