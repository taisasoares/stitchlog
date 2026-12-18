import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { fakeRecipeAccess } from '../access/recipe-access.fake';
import { errorHandler } from '../errors/errorHandler';
import { Material, RecipeMaterial } from './materials.entity';
import { MaterialsController } from './materials.controller';
import { MaterialsService } from './materials.service';
import { createFlowApp } from '../testing/flow-app';

type RepositoryStub = ConstructorParameters<typeof MaterialsService>[0];

function createTestApp() {
  const yarn = new Material(1, 'Fio de algodão');
  const scissors = new Material(2, 'Tesoura');
  const foreign = new Material(9, 'Marcador');
  const materials = [yarn, scissors, foreign];
  const owners = new Map<number, number>([[1, 7], [2, 7], [9, 8]]);
  let yarnLinked = true;
  let attachment: RecipeMaterial | null = null;
  const ownedBy = (userId: number) => materials.filter(
    (material) => owners.get(material.id) === userId,
  );
  const findMaterial = (id: number, userId: number) => ownedBy(userId).find(
    (material) => material.id === id,
  ) ?? null;
  const linkedMaterial = (
    material: Material,
    data: { quantity: number | null; notes: string | null },
    position: number,
  ) => new RecipeMaterial(
    material.id, material.name, data.quantity, data.notes, position,
  );

  const repository: RepositoryStub = {
    findAll: async (userId) => ownedBy(userId),
    findById: async (id, userId) => findMaterial(id, userId),
    findByName: async (name, userId) => ownedBy(userId).find(
      (material) => material.name.toLowerCase() === name.toLowerCase(),
    ) ?? null,
    create: async (_userId, { name }) => new Material(10, name),
    update: async (id, userId, { name }) => {
      const material = findMaterial(id, userId);
      if (!material) return null;
      material.name = name;
      return material;
    },
    reorder: async () => true,
    delete: async (id, userId) => {
      if (id === 1 && yarnLinked) {
        throw { code: '23503', constraint: 'recipe_materials_material_id_fkey' };
      }
      return findMaterial(id, userId) !== null;
    },
    findByRecipeId: async () => [
      ...(yarnLinked ? [linkedMaterial(yarn, { quantity: 2, notes: 'azul' }, 1)] : []),
      ...(attachment ? [attachment] : []),
    ],
    attachToRecipe: async (userId, _recipeId, materialId, data) => {
      attachment = linkedMaterial(findMaterial(materialId, userId)!, data, 2);
      return attachment;
    },
    updateRecipeMaterial: async () => attachment,
    detachFromRecipe: async (_userId, _recipeId, materialId) => {
      if (materialId === 1) yarnLinked = false;
      if (materialId === 2) attachment = null;
    },
  };

  const controller = new MaterialsController(new MaterialsService(
    repository,
    fakeRecipeAccess(new Map([[10, 7], [12, 8]])),
  ));
  const { app, authenticate } = createFlowApp();
  app.get('/api/materials', authenticate, controller.getAll);
  app.get('/api/materials/:id', authenticate, controller.getById);
  app.post('/api/materials', authenticate, controller.create);
  app.put('/api/materials/:id', authenticate, controller.update);
  app.delete('/api/materials/:id', authenticate, controller.remove);
  app.get('/api/recipes/:recipeId/materials', authenticate, controller.getRecipeMaterials);
  app.post('/api/recipes/:recipeId/materials', authenticate, controller.attachToRecipe);
  app.put('/api/recipes/:recipeId/materials/:materialId', authenticate, controller.updateRecipeMaterial);
  app.delete('/api/recipes/:recipeId/materials/:materialId', authenticate, controller.detachFromRecipe);
  app.use(errorHandler);
  return app;
}

test('creates normalized materials and rejects invalid or duplicate data', async () => {
  const app = createTestApp();

  const created = await request(app)
    .post('/api/materials')
    .send({ name: '  Marcador  ' })
    .expect(201);
  assert.equal(created.body.name, 'Marcador');
  assert.equal('kind' in created.body, false);

  await request(app).post('/api/materials').send({ name: '   ' }).expect(400);
  await request(app).post('/api/materials').send({ name: 'fio de algodão' }).expect(409);
});

test('stores quantity and notes and only deletes unlinked materials', async () => {
  const app = createTestApp();

  const linked = await request(app)
    .post('/api/recipes/10/materials')
    .send({ materialId: 2, quantity: 3, notes: '  prata  ' })
    .expect(201);
  assert.deepEqual(
    [linked.body.quantity, linked.body.notes, linked.body.position],
    [3, 'prata', 2],
  );

  await request(app).delete('/api/materials/1').expect(409);
  await request(app).delete('/api/recipes/10/materials/1').expect(204);
  await request(app).delete('/api/materials/1').expect(204);
});

test('accepts the largest quantity the database stores', async () => {
  const app = createTestApp();
  await request(app)
    .post('/api/recipes/10/materials')
    .send({ materialId: 2, quantity: 2_147_483_647 })
    .expect(201);
});

test('rejects fractional or non-positive quantities and long notes', async () => {
  const app = createTestApp();

  for (const body of [
    { materialId: 2, quantity: 1.5 },
    { materialId: 2, quantity: 0 },
    { materialId: 2, quantity: 2_147_483_648 },
    { materialId: 2, notes: 'a'.repeat(301) },
  ]) {
    await request(app).post('/api/recipes/10/materials').send(body).expect(400);
  }
});

test('materials and recipes of another user are invisible and cannot be linked', async () => {
  const app = createTestApp();

  const list = await request(app).get('/api/materials').expect(200);
  assert.deepEqual(list.body.map((material: { id: number }) => material.id), [1, 2]);
  await request(app).get('/api/materials/9').expect(404);
  await request(app).put('/api/materials/9').send({ name: 'Invadido' }).expect(404);
  await request(app).delete('/api/materials/9').expect(404);

  await request(app).get('/api/recipes/12/materials').expect(404);
  await request(app).post('/api/recipes/12/materials').send({ materialId: 2 }).expect(404);
  await request(app).put('/api/recipes/12/materials/2').send({ quantity: 1 }).expect(404);
  await request(app).delete('/api/recipes/12/materials/2').expect(404);
  assert.equal(
    (await request(app).post('/api/recipes/10/materials').send({ materialId: 9 }).expect(404))
      .body.error.code,
    'MATERIAL_NOT_FOUND',
  );
});
