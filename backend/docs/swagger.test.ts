import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import request from 'supertest';
import { listApiRoutes } from '../src/routes';
import { setupSwagger, swaggerDocument } from './swagger';

interface OpenApiSchema {
  $ref?: string;
  type?: string;
  format?: string;
  enum?: string[];
  required?: string[];
  properties?: Record<string, OpenApiSchema>;
  items?: OpenApiSchema;
}

interface OpenApiResponse {
  $ref?: string;
  content?: Record<string, {
    schema?: OpenApiSchema;
  }>;
}

interface OpenApiOperation {
  requestBody?: {
    content?: Record<string, {
      schema?: OpenApiSchema;
    }>;
  };
  responses?: Record<string, OpenApiResponse>;
  security?: Array<Record<string, unknown[]>>;
}

interface OpenApiDocument {
  openapi?: string;
  info?: {
    title?: string;
    version?: string;
  };
  servers?: Array<{
    url?: string;
  }>;
  paths?: Record<string, Record<string, OpenApiOperation>>;
  components?: {
    schemas?: Record<string, OpenApiSchema>;
    securitySchemes?: Record<string, Record<string, unknown>>;
  };
}

type OperationExpectation = readonly [
  path: string,
  method: string,
  statuses: readonly string[],
];

const document = swaggerDocument as OpenApiDocument;

function getOperation(path: string, method: string): OpenApiOperation {
  const operation = document.paths?.[path]?.[method];
  assert.ok(operation, `${method.toUpperCase()} ${path} must be documented`);
  return operation;
}

function getResponse(path: string, method: string, status: string): OpenApiResponse {
  const response = getOperation(path, method).responses?.[status];
  assert.ok(response, `${method.toUpperCase()} ${path} must document response ${status}`);
  return response;
}

function expectOperations(operations: readonly OperationExpectation[]): void {
  for (const [path, method, statuses] of operations) {
    for (const status of statuses) getResponse(path, method, status);
  }
}

function expectBearerAuth(operations: ReadonlyArray<readonly [string, string]>): void {
  for (const [path, method] of operations) {
    assert.deepEqual(getOperation(path, method).security, [{ bearerAuth: [] }]);
  }
}

test('Swagger document identifies StitchLog, its version and server', () => {
  assert.equal(document.openapi, '3.0.3');
  assert.equal(document.info?.title, 'StitchLog API');
  assert.equal(document.info?.version, '1.0.0');
  assert.match(document.servers?.[0]?.url || '', /^http:\/\/localhost:\d+$/);
});

test('OpenAPI documents the main resource and login schemas', () => {
  const schemas = document.components?.schemas;

  assert.deepEqual(schemas?.Recipe?.required, [
    'id',
    'title',
    'description',
    'difficulty',
    'category_id',
    'category',
    'created_at',
  ]);
  assert.equal(schemas?.Recipe?.properties?.created_at?.format, 'date-time');

  assert.deepEqual(schemas?.RecipeInput?.required, ['title', 'difficulty']);
  assert.equal(schemas?.RecipeInput?.properties?.categoryId?.type, 'integer');
  assert.deepEqual(
    schemas?.RecipeInput?.properties?.difficulty?.enum,
    ['Iniciante', 'Intermediário', 'Avançado'],
  );

  assert.deepEqual(schemas?.Category?.required, ['id', 'name']);
  assert.deepEqual(schemas?.CategoryInput?.required, ['name']);

  assert.deepEqual(schemas?.Tag?.required, ['id', 'name']);
  assert.deepEqual(schemas?.TagInput?.required, ['name']);

  assert.deepEqual(schemas?.Material?.required, ['id', 'name']);
  assert.deepEqual(schemas?.MaterialInput?.required, ['name']);
  assert.deepEqual(
    schemas?.RecipeMaterial?.required,
    ['id', 'name', 'quantity', 'notes', 'position'],
  );

  assert.deepEqual(
    schemas?.Execution?.required,
    [
      'id', 'recipe_id', 'recipe_title', 'status',
      'progress', 'version_id', 'revision', 'started_at', 'updated_at', 'completed_at',
    ],
  );
  assert.deepEqual(schemas?.ExecutionCreateInput?.required, ['recipeId']);
  assert.deepEqual(
    schemas?.ExecutionProgress?.required,
    ['execution_id', 'completed_items', 'total_items', 'progress'],
  );

  assert.deepEqual(schemas?.LoginRequest?.required, ['email', 'password']);
  assert.equal(schemas?.LoginRequest?.properties?.email?.format, 'email');

  assert.deepEqual(schemas?.LoginResponse?.required, ['token', 'user']);
  assert.equal(
    schemas?.LoginResponse?.properties?.user?.$ref,
    '#/components/schemas/PublicUser',
  );
  assert.ok(schemas?.PublicUser);
  assert.ok(schemas?.ErrorResponse);
});

test('OpenAPI documents CRUD and association endpoints', () => {
  expectOperations([
    ['/api/executions', 'get', ['200', '500']],
    ['/api/executions/{id}', 'get', ['200', '400', '404', '500']],
    ['/api/executions', 'post', ['201', '400', '401', '404', '500']],
    ['/api/executions/{id}', 'delete', ['204', '400', '401', '404', '500']],
    ['/api/executions/{id}/progress', 'get', ['200', '400', '404', '500']],
    ['/api/users/{userId}/favorites', 'get', ['200']],
    ['/api/users/{userId}/favorites/{recipeId}', 'post', ['204', '409']],
    ['/api/users/{userId}/favorites/{recipeId}', 'delete', ['204']],
    ['/api/users', 'post', ['201', '400', '409', '500']],
    ['/api/users/{id}', 'get', ['200', '400', '401', '404', '500']],
    ['/api/users/{id}', 'put', ['200', '400', '401', '403', '404', '409', '500']],
    ['/api/users/{id}', 'delete', ['204', '400', '401', '403', '404', '500']],
    ['/api/materials', 'get', ['200', '500']],
    ['/api/materials/{id}', 'get', ['200', '400', '404', '500']],
    ['/api/materials', 'post', ['201', '400', '401', '409', '500']],
    ['/api/materials/{id}', 'put', ['200', '400', '401', '404', '409', '500']],
    ['/api/materials/{id}', 'delete', ['204', '400', '401', '404', '409', '500']],
    ['/api/recipes/{recipeId}/materials', 'get', ['200', '400', '404', '500']],
    ['/api/recipes/{recipeId}/materials', 'post', ['201', '400', '401', '404', '409', '500']],
    ['/api/recipes/{recipeId}/materials/{materialId}', 'put', ['200', '400', '401', '404', '500']],
    ['/api/recipes/{recipeId}/materials/{materialId}', 'delete', ['204', '400', '401', '404', '500']],
    ['/api/tags', 'get', ['200', '500']],
    ['/api/tags/{id}', 'get', ['200', '400', '404', '500']],
    ['/api/tags', 'post', ['201', '400', '401', '409', '500']],
    ['/api/tags/{id}', 'put', ['200', '400', '401', '404', '409', '500']],
    ['/api/tags/{id}', 'delete', ['204', '400', '401', '404', '500']],
    ['/api/recipes/{recipeId}/tags', 'get', ['200', '400', '404', '500']],
    ['/api/recipes/{recipeId}/tags/{tagId}', 'post', ['204', '400', '401', '404', '500']],
    ['/api/recipes/{recipeId}/tags/{tagId}', 'delete', ['204', '400', '401', '404', '500']],
    ['/api/categories', 'get', ['200', '500']],
    ['/api/categories/{id}', 'get', ['200', '400', '404', '500']],
    ['/api/categories', 'post', ['201', '400', '401', '409', '500']],
    ['/api/categories/{id}', 'put', ['200', '400', '401', '404', '409', '500']],
    ['/api/categories/{id}', 'delete', ['204', '400', '401', '404', '500']],
    ['/api/recipes', 'get', ['200', '400', '500']],
    ['/api/recipes/{id}', 'get', ['200', '400', '404', '500']],
    ['/api/recipes', 'post', ['201', '400', '401', '404', '500']],
    ['/api/recipes/{id}', 'put', ['200', '400', '401', '404', '500']],
    ['/api/recipes/{id}', 'delete', ['204', '400', '401', '404', '500']],
    ['/api/trash/recipes', 'get', ['200', '401', '500']],
    ['/api/trash/recipes/{id}/restore', 'post', ['204', '400', '401', '404', '500']],
    ['/api/trash/recipes/{id}', 'delete', ['204', '400', '401', '404', '500']],
  ]);
});

test('OpenAPI documents exactly the mounted routes', () => {
  const mounted = listApiRoutes()
    .map(({ method, path }) => `${method} /api${path.replace(/:(\w+)/g, '{$1}')}`);
  const documented = Object.entries(document.paths ?? {})
    .flatMap(([path, operations]) => Object.keys(operations).map((method) => `${method} ${path}`));
  assert.deepEqual(documented.sort(), mounted.sort());
});

test('OpenAPI no longer documents the removed step endpoints', () => {
  assert.deepEqual(Object.keys(document.paths ?? {}).filter((path) => path.includes('steps')), []);
  assert.equal(document.paths?.['/api/executions/{id}']?.put, undefined);
});

test('OpenAPI documents calculated execution progress', () => {
  assert.equal(
    getResponse('/api/executions/{id}/progress', 'get', '200')
      .content?.['application/json']?.schema?.$ref,
    '#/components/schemas/ExecutionProgress',
  );
});

test('OpenAPI requires a token everywhere except login and sign up', () => {
  for (const [path, operations] of Object.entries(document.paths ?? {})) {
    for (const [method, operation] of Object.entries(operations)) {
      if (path === '/api/login' || (path === '/api/users' && method === 'post')) continue;
      assert.deepEqual(
        operation.security,
        [{ bearerAuth: [] }],
        `${method.toUpperCase()} ${path} must require a token`,
      );
      assert.ok(operation.responses?.['401'], `${method.toUpperCase()} ${path} must document 401`);
      if (path === '/api/users/{id}' && (method === 'put' || method === 'delete')) continue;
      assert.equal(operation.responses?.['403'], undefined, `${path}: alheio responde 404`);
    }
  }
});

test('OpenAPI documents recipe image upload and retrieval', () => {
  const upload = getOperation('/api/recipes/{id}/image', 'put');
  const image = upload.requestBody?.content?.['multipart/form-data']?.schema;
  assert.equal(image?.properties?.image?.format, 'binary');
  assert.deepEqual(upload.security, [{ bearerAuth: [] }]);
  for (const status of ['200', '400', '401', '404', '413', '500']) {
    assert.ok(upload.responses?.[status]);
  }

  const download = getOperation('/api/recipes/{id}/image', 'get');
  assert.equal(
    download.responses?.['200']?.content?.['image/png']?.schema?.format,
    'binary',
  );
});

test('OpenAPI responses reference the expected schemas', () => {
  const recipeListSchema = getResponse('/api/recipes', 'get', '200')
    .content?.['application/json']?.schema;
  assert.deepEqual(recipeListSchema?.required, ['items', 'total']);
  assert.equal(recipeListSchema?.properties?.items?.items?.$ref, '#/components/schemas/Recipe');

  for (const [path, method, status, schemaRef] of [
    ['/api/recipes/{id}', 'get', '200', '#/components/schemas/Recipe'],
    ['/api/recipes', 'post', '201', '#/components/schemas/Recipe'],
    ['/api/recipes/{id}', 'put', '200', '#/components/schemas/Recipe'],
    ['/api/login', 'post', '200', '#/components/schemas/LoginResponse'],
  ] as const) {
    assert.equal(
      getResponse(path, method, status).content?.['application/json']?.schema?.$ref,
      schemaRef,
    );
  }

  assert.equal(getResponse('/api/recipes/{id}', 'delete', '204').content, undefined);

  for (const [path, method, status] of [
    ['/api/recipes/{id}', 'get', '400'],
    ['/api/recipes/{id}', 'get', '404'],
    ['/api/recipes', 'post', '400'],
    ['/api/recipes', 'post', '401'],
    ['/api/recipes', 'post', '404'],
    ['/api/recipes/{id}', 'put', '400'],
    ['/api/recipes/{id}', 'put', '401'],
    ['/api/recipes/{id}', 'put', '404'],
    ['/api/recipes/{id}', 'delete', '400'],
    ['/api/recipes/{id}', 'delete', '401'],
    ['/api/recipes/{id}', 'delete', '404'],
    ['/api/login', 'post', '400'],
    ['/api/login', 'post', '401'],
  ] as const) {
    assert.equal(
      getResponse(path, method, status).content?.['application/json']?.schema?.$ref,
      '#/components/schemas/ErrorResponse',
    );
  }

  for (const [path, method] of [
    ['/api/recipes', 'get'],
    ['/api/recipes/{id}', 'get'],
    ['/api/recipes', 'post'],
    ['/api/recipes/{id}', 'put'],
    ['/api/recipes/{id}', 'delete'],
    ['/api/login', 'post'],
  ] as const) {
    assert.equal(
      getResponse(path, method, '500').$ref,
      '#/components/responses/InternalServerError',
    );
  }
});

test('POST and PUT Recipe operations document their request bodies', () => {
  for (const [path, method] of [
    ['/api/recipes', 'post'],
    ['/api/recipes/{id}', 'put'],
  ] as const) {
    const schema = getOperation(path, method)
      .requestBody?.content?.['application/json']?.schema;

    assert.deepEqual(schema, { $ref: '#/components/schemas/RecipeInput' });
  }
});

test('OpenAPI documents login and its responses', () => {
  const login = getOperation('/api/login', 'post');

  assert.deepEqual(
    login.requestBody?.content?.['application/json']?.schema,
    { $ref: '#/components/schemas/LoginRequest' },
  );
  for (const status of ['200', '400', '401', '429', '500']) {
    assert.ok(login.responses?.[status], `POST /api/login must document response ${status}`);
  }
});

test('OpenAPI configures bearerAuth and leaves login public', () => {
  const bearerAuth = document.components?.securitySchemes?.bearerAuth;

  assert.equal(bearerAuth?.type, 'http');
  assert.equal(bearerAuth?.scheme, 'bearer');
  assert.equal(bearerAuth?.bearerFormat, 'JWT');
  assert.equal(getOperation('/api/login', 'post').security, undefined);
});

test('GET /api-docs loads the Swagger UI', async () => {
  const app = express();
  setupSwagger(app);

  await request(app)
    .get('/api-docs')
    .expect(301)
    .expect('Location', '/api-docs/');

  const response = await request(app)
    .get('/api-docs/')
    .expect(200)
    .expect('Content-Type', /html/);

  assert.match(response.text, /Swagger UI/);

  await request(app)
    .get('/api-docs/swagger-ui.css')
    .expect(200)
    .expect('Content-Type', /css/);

  await request(app)
    .get('/api-docs/swagger-ui-bundle.js')
    .expect(200)
    .expect('Content-Type', /javascript/);
});

test('GET /api-docs.json exposes the generated OpenAPI document', async () => {
  const app = express();
  setupSwagger(app);

  const response = await request(app)
    .get('/api-docs.json')
    .expect(200)
    .expect('Content-Type', /json/);

  assert.equal(response.body.info.title, 'StitchLog API');
});

test('OpenAPI documents the structured recipe content', () => {
  expectOperations([
    ['/api/recipes/{recipeId}/content', 'get', ['200', '400', '401', '404', '500']],
    ['/api/stitch-types', 'get', ['200', '401', '500']],
    ['/api/recipes', 'post', ['201', '400', '404', '413']],
    ['/api/recipes/{id}', 'put', ['200', '409', '413']],
  ]);
  expectBearerAuth([
    ['/api/recipes/{recipeId}/content', 'get'],
    ['/api/stitch-types', 'get'],
  ]);

  const schemas = document.components?.schemas;
  const input = schemas?.RecipeInput?.properties;
  assert.ok(input?.tagIds && input.materials && input.content);
  for (const [, name] of JSON.stringify(document).matchAll(/#\/components\/schemas\/(\w+)/g)) {
    assert.ok(schemas?.[name], name);
  }
});
