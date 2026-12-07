import { pageParameters, pageSchema } from './swagger.shared';

const filterParameters = [
  { in: 'query', name: 'status', schema: { type: 'string', enum: ['in_progress', 'completed'] } },
  {
    in: 'query',
    name: 'search',
    schema: { type: 'string', maxLength: 200 },
    description: 'Parte do título da receita, sem diferenciar acentos e maiúsculas.',
  },
  { in: 'query', name: 'recipeId', schema: { type: 'integer', minimum: 1 } },
];
const count = { type: 'integer', minimum: 0 };
const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema: object) => ({ content: { 'application/json': { schema } } });
const positive = { type: 'integer', minimum: 1 };
const key = { type: 'string', maxLength: 64 };

const responses = {
  200: { description: 'Estado atual da execução.', ...json(ref('ExecutionState')) },
  400: { $ref: '#/components/responses/BadRequest' },
  401: { $ref: '#/components/responses/Unauthorized' },
  404: { $ref: '#/components/responses/NotFound' },
  500: { $ref: '#/components/responses/InternalServerError' },
};
const parameters = [{ $ref: '#/components/parameters/ExecutionId' }];

export const executionPaths = {
  '/api/executions': {
    get: {
      tags: ['Executions'],
      summary: 'Lista as execuções do usuário autenticado',
      description: 'Concluídas vêm pela data de conclusão; as demais, pelo último avanço.',
      security: [{ bearerAuth: [] }],
      parameters: [...filterParameters, ...pageParameters],
      responses: {
        200: {
          description: 'Uma página de execuções.',
          ...json(pageSchema('Execution', {
            counts: {
              type: 'object',
              description: 'Por situação, considerando `search` e `recipeId`.',
              properties: { in_progress: count, completed: count },
            },
          })),
        },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        500: { $ref: '#/components/responses/InternalServerError' },
      },
    },
    post: {
      tags: ['Executions'],
      summary: 'Inicia uma execução para o usuário autenticado',
      description: 'Basta `recipeId`: o andamento começa do início. Receita sem passo a passo responde 409 `RECIPE_CONTENT_EMPTY`.',
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          'application/json': {
            schema: { $ref: '#/components/schemas/ExecutionCreateInput' },
          },
        },
      },
      responses: {
        201: {
          description: 'Execução iniciada.',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/Execution' } },
          },
        },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        404: { $ref: '#/components/responses/NotFound' },
        409: { description: '`RECIPE_CONTENT_EMPTY`: receita sem passo a passo.' },
        500: { $ref: '#/components/responses/InternalServerError' },
      },
    },
  },
  '/api/executions/{id}': {
    get: {
      tags: ['Executions'],
      summary: 'Consulta uma execução pelo ID',
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/ExecutionId' }],
      responses: {
        200: {
          description: 'Execução encontrada.',
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/Execution' } },
          },
        },
        400: { $ref: '#/components/responses/BadRequest' },
        404: { $ref: '#/components/responses/NotFound' },
        401: { $ref: '#/components/responses/Unauthorized' },
        500: { $ref: '#/components/responses/InternalServerError' },
      },
    },
    delete: {
      tags: ['Executions'],
      summary: 'Exclui a própria execução',
      security: [{ bearerAuth: [] }],
      parameters: [{ $ref: '#/components/parameters/ExecutionId' }],
      responses: {
        204: { description: 'Execução excluída.' },
        400: { $ref: '#/components/responses/BadRequest' },
        401: { $ref: '#/components/responses/Unauthorized' },
        404: { $ref: '#/components/responses/NotFound' },
        500: { $ref: '#/components/responses/InternalServerError' },
      },
    },
  },
  '/api/executions/{id}/state': {
    get: {
      tags: ['Executions'],
      summary: 'Estado completo do acompanhamento, para retomar de onde parou',
      security: [{ bearerAuth: [] }],
      parameters,
      responses,
    },
  },
  '/api/executions/{id}/actions': {
    post: {
      tags: ['Executions'],
      summary: 'Aplica uma ação de acompanhamento',
      description: [
        '`advance` conclui o item atual; `back` e `goto` apenas mudam a posição.',
        '`complete_row`, `uncomplete_row`, `complete_guidance`, `uncomplete_guidance`',
        'agem na posição atual ou na informada em `at`.',
        'Concluir um item (inclusive por `advance`) conclui os anteriores pendentes da mesma',
        'seção e unidade; desmarcá-lo desmarca os posteriores, que voltam ao começo.',
        '`end_condition` informa que a condição foi atingida (`scope`: `rows` ou `instructions`);',
        '`reopen_condition` desfaz. `restart_unit` apaga o progresso de uma unidade.',
      ].join(' '),
      security: [{ bearerAuth: [] }],
      parameters,
      requestBody: { required: true, ...json(ref('ExecutionAction')) },
      responses: {
        ...responses,
        409: {
          description: '`EXECUTION_REVISION_CONFLICT` ou `EXECUTION_ACTION_NOT_ALLOWED`.',
        },
      },
    },
  },
  '/api/executions/{id}/timeline': {
    get: {
      tags: ['Executions'],
      summary: 'Carreiras e orientações concluídas, por data',
      description: 'Reflete o progresso atual: desmarcar ou reiniciar retira os itens. Itens concluídos antes do registro de datas entram só na contagem `undatedItems`.',
      security: [{ bearerAuth: [] }],
      parameters,
      responses: {
        ...responses,
        200: { description: 'Linha do tempo.', ...json(ref('ExecutionTimeline')) },
      },
    },
  },
  '/api/executions/{id}/progress': {
    get: {
      tags: ['Executions'],
      summary: 'Consulta o progresso da execução',
      security: [{ bearerAuth: [] }],
      description: 'Conta carreiras e orientações concluídas. O percentual é nulo enquanto houver repetição de carreiras em aberto.',
      parameters: [{ $ref: '#/components/parameters/ExecutionId' }],
      responses: {
        200: {
          description: 'Progresso calculado com sucesso.',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ExecutionProgress' },
            },
          },
        },
        400: { $ref: '#/components/responses/BadRequest' },
        404: { $ref: '#/components/responses/NotFound' },
        401: { $ref: '#/components/responses/Unauthorized' },
        500: { $ref: '#/components/responses/InternalServerError' },
      },
    },
  },
};

export const executionSchemas = {
  ExecutionTimeline: {
    type: 'object',
    required: ['startedAt', 'completedAt', 'undatedItems', 'items'],
    properties: {
      startedAt: { type: 'string', format: 'date-time' },
      completedAt: { type: 'string', format: 'date-time', nullable: true },
      undatedItems: { type: 'integer', minimum: 0 },
      items: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            type: { type: 'string', enum: ['row', 'guidance'] },
            stepKey: key,
            unit: positive,
            pass: positive,
            row: { ...positive, nullable: true },
            completedAt: { type: 'string', format: 'date-time' },
          },
        },
      },
    },
  },
  ExecutionPosition: {
    type: 'object',
    required: ['stepKey', 'unit', 'pass'],
    properties: {
      stepKey: key,
      unit: positive,
      pass: { ...positive, description: 'Passagem do bloco; 1 fora de blocos.' },
      row: { ...positive, nullable: true, description: 'Nulo em orientações.' },
    },
  },
  ExecutionAction: {
    type: 'object',
    required: ['type', 'revision'],
    properties: {
      type: {
        type: 'string',
        enum: [
          'advance', 'back', 'goto', 'complete_row', 'uncomplete_row', 'complete_guidance',
          'uncomplete_guidance', 'end_condition', 'reopen_condition',
          'restart_unit',
        ],
      },
      revision: { type: 'integer', minimum: 0, description: 'A recebida no último estado.' },
      to: ref('ExecutionPosition'),
      at: ref('ExecutionPosition'),
      scope: { type: 'string', enum: ['rows', 'instructions'] },
      stepKey: key,
      instructionKey: key,
      sectionKey: key,
      unit: positive,
    },
    example: { type: 'advance', revision: 0 },
  },
  ExecutionState: {
    type: 'object',
    properties: {
      executionId: positive,
      recipeId: positive,
      versionId: positive,
      outdated: { type: 'boolean', description: 'A receita mudou depois do início.' },
      revision: { type: 'integer', minimum: 0 },
      completedItems: { type: 'integer', minimum: 0 },
      totalItems: { type: 'integer', minimum: 0 },
      progress: { type: 'integer', nullable: true, minimum: 0, maximum: 100 },
      completed: { type: 'boolean' },
      content: {
        type: 'object',
        description: 'Passo a passo da versão acompanhada.',
        required: ['glossary', 'sections'],
        properties: {
          glossary: { type: 'array', items: ref('GlossaryEntry') },
          sections: { type: 'array', items: ref('ContentSection') },
        },
      },
      occurrences: { type: 'array', items: { type: 'object' } },
      cursor: { type: 'object', nullable: true },
      row: { type: 'object', nullable: true, description: 'Andamento da carreira atual.' },
      loops: { type: 'array', items: { type: 'object' } },
    },
  },
};
