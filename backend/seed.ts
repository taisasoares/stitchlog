import 'dotenv/config';
import * as fs from 'fs';
import * as path from 'path';
import { SEED_CONTENT } from './seed.content';
import { pool } from './src/db';
import { ExecutionTracker } from './src/executions/execution-tracker';
import { ContentRepository } from './src/recipe-content/content.repository';
import { parseRecipeContent } from './src/recipe-content/content.validator';
import { assertSeedAllowed } from './src/seed-guard';

async function run(): Promise<void> {
  assertSeedAllowed(process.env);
  const sql = fs.readFileSync(path.join(process.cwd(), 'seed.sql'), 'utf-8');
  await pool.query(sql);

  const content = new ContentRepository();
  const tracker = new ExecutionTracker();
  const { rows: recipes } = await pool.query<{ id: number; user_id: number; title: string }>(
    'SELECT id, user_id, title FROM recipes ORDER BY id',
  );

  for (const [index, recipe] of recipes.entries()) {
    const parsed = parseRecipeContent(SEED_CONTENT[recipe.title]);
    if (!parsed.ok) {
      throw new Error(`Seed inválida em "${recipe.title}": ${JSON.stringify(parsed.issues)}`);
    }
    await content.replace(recipe.id, parsed.content);

    if (index === 0) {
      const execution = await tracker.start(recipe.user_id, recipe.id);
      for (let revision = 0; revision < 5; revision += 1) {
        await tracker.act(recipe.user_id, execution!, revision, { type: 'advance' });
      }
    }
  }
  console.log('Seed concluída com sucesso.');
}

run()
  .catch((error) => {
    console.error('Erro ao executar a seed:', error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
