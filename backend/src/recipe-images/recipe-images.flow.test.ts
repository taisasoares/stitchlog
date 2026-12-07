import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import express from 'express';
import request from 'supertest';
import { fakeRecipeAccess } from '../access/recipe-access.fake';
import { errorHandler } from '../errors/errorHandler';
import { ImageStorage } from '../images/image.storage';
import { RecipeImagesController } from './recipe-images.controller';
import { RecipeImageMetadata, SaveRecipeImageData } from './recipe-images.repository';
import { MAX_RECIPE_IMAGE_SIZE } from '../limits';
import { RecipeImagesService } from './recipe-images.service';
import { parseImage } from '../images/image-upload';
import { createFlowApp } from '../testing/flow-app';

const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1]);

function upload(app: express.Express, recipeId: number, image = PNG) {
  return request(app).put(`/api/recipes/${recipeId}/image`)
    .attach('image', image, { filename: 'image.png', contentType: 'image/png' });
}

test('recipe image upload validates, stores, replaces and serves files', async () => {
  const directory = await mkdtemp(path.join(os.tmpdir(), 'stitchlog-images-'));
  let metadata: RecipeImageMetadata | null = null;
  const repository = {
    findByRecipeId: async () => metadata,
    save: async (data: SaveRecipeImageData) => {
      const previous = metadata?.filename ?? null;
      metadata = { ...data, updatedAt: new Date() };
      return previous;
    },
    delete: async () => {
      const previous = metadata?.filename ?? null;
      metadata = null;
      return previous;
    },
  };
  const service = new RecipeImagesService(
    repository,
    fakeRecipeAccess(new Map([[1, 7], [2, 8]])),
    new ImageStorage(directory),
  );
  const controller = new RecipeImagesController(service);
  const { app, authenticate } = createFlowApp();
  app.get('/api/recipes/:id/image', authenticate, controller.get);
  app.put('/api/recipes/:id/image', authenticate, parseImage, controller.upload);
  app.delete('/api/recipes/:id/image', authenticate, controller.remove);
  app.use(errorHandler);

  try {
    await upload(app, 1)
      .expect(200, { image_url: '/api/recipes/1/image' });
    const downloaded = await request(app).get('/api/recipes/1/image')
      .expect(200)
      .expect('Content-Type', /image\/png/);
    assert.deepEqual(downloaded.body, PNG);

    const { etag } = downloaded.headers;
    assert.equal(downloaded.headers['cache-control'], 'private, no-cache');
    assert.match(downloaded.headers.vary, /Authorization/);
    await request(app).get('/api/recipes/1/image').set('If-None-Match', etag).expect(304);
    await new Promise((resolve) => setTimeout(resolve, 5));
    await upload(app, 1).expect(200);
    await request(app).get('/api/recipes/1/image').set('If-None-Match', etag).expect(200);

    await upload(app, 1).expect(200);
    assert.equal((await readdir(directory)).length, 1);

    await upload(app, 1, Buffer.from('fake')).expect(400);
    await upload(app, 1, Buffer.alloc(MAX_RECIPE_IMAGE_SIZE + 1)).expect(413);
    const empty = await upload(app, 1, Buffer.alloc(0)).expect(400);
    assert.equal(empty.body.error.code, 'INVALID_IMAGE_UPLOAD');
    const malformed = await request(app).put('/api/recipes/1/image')
      .set('Content-Type', 'multipart/form-data; boundary=x')
      .send('--x\r\nsem fim')
      .expect(400);
    assert.equal(malformed.body.error.code, 'INVALID_IMAGE_UPLOAD');
    await upload(app, 2).expect(404);
    await request(app).get('/api/recipes/2/image').expect(404);

    await request(app).delete('/api/recipes/2/image').expect(404);
    assert.equal((await readdir(directory)).length, 1);
    await request(app).delete('/api/recipes/1/image').expect(204);
    assert.deepEqual(await readdir(directory), []);
    await request(app).get('/api/recipes/1/image').expect(404);
    await request(app).delete('/api/recipes/1/image').expect(204);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

test('a failure removing the replaced cover does not fail the upload', async (t) => {
  const log = t.mock.method(console, 'error', () => {});
  const service = new RecipeImagesService(
    { findByRecipeId: async () => null, save: async () => 'old.png', delete: async () => null },
    fakeRecipeAccess(new Map([[1, 7]])),
    {
      write: async () => 'new.png',
      read: async () => PNG,
      delete: async () => { throw new Error('disco indisponível'); },
    },
  );

  await service.upload(1, 7, { buffer: PNG, mimetype: 'image/png' });
  assert.equal(log.mock.callCount(), 1);
});
