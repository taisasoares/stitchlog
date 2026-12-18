const key = {
  type: 'string',
  maxLength: 64,
  description: 'Identificador estável do item. Opcional no envio: o servidor gera se faltar.',
};
const note = { type: 'string', maxLength: 1000, nullable: true };
const positive = (maximum: number) => ({ type: 'integer', minimum: 1, maximum });
const rowRange = {
  type: 'object',
  nullable: true,
  readOnly: true,
  description: 'Números calculados; nulo quando dependem de uma repetição condicional anterior.',
  properties: {
    first: { type: 'integer', nullable: true },
    last: { type: 'integer', nullable: true },
  },
};
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const list = (items: object, maxItems: number) => ({ type: 'array', maxItems, items });

export const contentSchemas = {
  Repeat: {
    type: 'object',
    required: ['mode'],
    description: '`fixed` exige `count`; `until` exige `condition`.',
    properties: {
      mode: { type: 'string', enum: ['fixed', 'until'] },
      count: positive(1000),
      condition: { type: 'string', maxLength: 300, example: 'atingir 20 cm' },
    },
  },
  Instruction: {
    type: 'object',
    required: ['kind'],
    description: [
      '`stitch`: `quantity` e exatamente um entre `stitchTypeId` e `glossaryKey`.',
      '`action`: `text`, com `quantity` opcional.',
      '`group`: `repeat` e `instructions` (sem outros grupos), com `samePoint` opcional.',
    ].join(' '),
    properties: {
      kind: { type: 'string', enum: ['stitch', 'action', 'group'] },
      key,
      stitchTypeId: { type: 'integer', nullable: true, example: 3 },
      glossaryKey: { type: 'string', nullable: true },
      quantity: { ...positive(10000), nullable: true },
      text: { type: 'string', maxLength: 300 },
      repeat: ref('Repeat'),
      samePoint: { type: 'boolean', description: 'Todo o grupo no mesmo ponto de base.' },
      instructions: list(ref('Instruction'), 100),
      note,
    },
  },
  ContentStep: {
    type: 'object',
    required: ['kind'],
    description: [
      '`row`: `instructions` e um entre `rowCount` (carreiras idênticas) e `until`.',
      '`guidance`: `text` e `requiresCompletion`.',
      '`row_block`: `repeat` e `steps` (carreiras e orientações, sem outros blocos).',
    ].join(' '),
    properties: {
      kind: { type: 'string', enum: ['row', 'guidance', 'row_block'] },
      key,
      rowCount: { ...positive(1000), nullable: true },
      until: { type: 'string', maxLength: 300, nullable: true },
      expectedStitches: { type: 'integer', minimum: 0, maximum: 100000, nullable: true },
      instructions: list(ref('Instruction'), 100),
      text: { type: 'string', maxLength: 2000 },
      requiresCompletion: { type: 'boolean' },
      repeat: ref('Repeat'),
      steps: list(ref('ContentStep'), 500),
      rows: rowRange,
      rowsPerPass: { type: 'integer', nullable: true, readOnly: true },
      note,
    },
  },
  ContentSection: {
    type: 'object',
    required: ['name', 'steps'],
    properties: {
      key,
      name: { type: 'string', maxLength: 120, example: 'Asas' },
      units: { ...positive(1000), default: 1 },
      note,
      steps: list(ref('ContentStep'), 500),
      totalRows: { type: 'integer', nullable: true, readOnly: true },
    },
  },
  GlossaryEntry: {
    type: 'object',
    required: ['term'],
    properties: {
      key,
      term: { type: 'string', maxLength: 80 },
      abbreviation: { type: 'string', maxLength: 20, nullable: true },
      definition: { type: 'string', maxLength: 2000, nullable: true },
    },
  },
  RecipeContentInput: {
    type: 'object',
    required: ['sections'],
    properties: {
      baseVersionId: {
        type: 'integer',
        nullable: true,
        description: 'Obrigatório na edição: `versionId` que foi carregado (nulo se não havia).',
      },
      glossary: list(ref('GlossaryEntry'), 100),
      sections: list(ref('ContentSection'), 50),
    },
  },
  RecipeContent: {
    type: 'object',
    required: ['versionId', 'glossary', 'sections'],
    properties: {
      versionId: { type: 'integer', nullable: true },
      glossary: list(ref('GlossaryEntry'), 100),
      sections: list(ref('ContentSection'), 50),
    },
  },
  StitchType: {
    type: 'object',
    required: ['id', 'abbreviation', 'name'],
    properties: {
      id: { type: 'integer', example: 3 },
      abbreviation: { type: 'string', example: 'pb' },
      name: { type: 'string', example: 'Ponto baixo' },
    },
  },
};

const response = (name: string) => ({ $ref: `#/components/responses/${name}` });
const json = (schema: object) => ({ 'application/json': { schema } });

export const contentPaths = {
  '/api/recipes/{recipeId}/content': {
    get: {
      tags: ['Recipes'],
      summary: 'Consulta o passo a passo estruturado, com a numeração das carreiras',
      description: 'A gravação é feita junto com a receita, pelo campo `content`.',
      security: [{ bearerAuth: [] }],
      parameters: [{
        name: 'recipeId', in: 'path', required: true, schema: positive(2147483647),
      }],
      responses: {
        200: { description: 'Conteúdo da receita.', content: json(ref('RecipeContent')) },
        400: response('BadRequest'),
        401: response('Unauthorized'),
        404: response('NotFound'),
        500: response('InternalServerError'),
      },
    },
  },
  '/api/stitch-types': {
    get: {
      tags: ['Recipes'],
      summary: 'Lista o catálogo fixo de pontos',
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: 'Catálogo de pontos.',
          content: json({ type: 'array', items: ref('StitchType') }),
        },
        401: response('Unauthorized'),
        500: response('InternalServerError'),
      },
    },
  },
};
