import 'dotenv/config';
import path from 'node:path';
import type { SignOptions } from 'jsonwebtoken';

export interface Config {
  port: number;
  jwtSecret: string;
  jwtExpiresIn: NonNullable<SignOptions['expiresIn']>;
}

export function loadDatabaseUrl(): string {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error("Variável de ambiente DATABASE_URL é obrigatória!!");
  }

  return databaseUrl;
}

export function loadConfig(): Config {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('Variável de ambiente JWT_SECRET é obrigatória!!');
  }

  loadDatabaseUrl();

  return {
    port: parseInt(process.env.PORT || '3000', 10),
    jwtSecret,
    jwtExpiresIn: parseExpiresIn(process.env.JWT_EXPIRES_IN),
  };
}

export function loadRecipeImageDir(): string {
  return path.resolve(process.env.RECIPE_IMAGE_DIR || path.join('uploads', 'recipes'));
}

export function parseExpiresIn(value: string | undefined): NonNullable<SignOptions['expiresIn']> {
  if (!value) return '1h';
  return /^\d+$/.test(value) ? Number(value) : value as NonNullable<SignOptions['expiresIn']>;
}
