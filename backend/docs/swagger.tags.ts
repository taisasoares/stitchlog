import { catalogOrderPath } from './swagger.shared';

export const tagPaths = {
    '/api/tags': {
      get: {
        tags: ['Tags'],
        summary: 'Lista as tags do usuário autenticado',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Lista de tags retornada com sucesso.',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Tag' } },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
      post: {
        tags: ['Tags'],
        summary: 'Cadastra uma tag',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/TagInput' } },
          },
        },
        responses: {
          201: {
            description: 'Tag criada.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Tag' } },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          409: { $ref: '#/components/responses/Conflict' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
    },
    '/api/tags/order': catalogOrderPath('Tags', 'as tags'),
    '/api/tags/{id}': {
      get: {
        tags: ['Tags'],
        summary: 'Consulta uma tag pelo ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/TagId' }],
        responses: {
          200: {
            description: 'Tag encontrada.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Tag' } },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
          401: { $ref: '#/components/responses/Unauthorized' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
      put: {
        tags: ['Tags'],
        summary: 'Atualiza uma tag',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/TagId' }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/TagInput' } },
          },
        },
        responses: {
          200: {
            description: 'Tag atualizada.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Tag' } },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
          409: { $ref: '#/components/responses/Conflict' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
      delete: {
        tags: ['Tags'],
        summary: 'Exclui uma tag e seus vínculos, preservando as receitas',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/TagId' }],
        responses: {
          204: { description: 'Tag excluída.' },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
    },
    '/api/recipes/{recipeId}/tags': {
      get: {
        tags: ['Tags'],
        summary: 'Lista as tags de uma receita',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/RecipeId' }],
        responses: {
          200: {
            description: 'Tags da receita retornadas com sucesso.',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Tag' } },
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
    '/api/recipes/{recipeId}/tags/{tagId}': {
      post: {
        tags: ['Tags'],
        summary: 'Associa uma tag à receita do usuário autenticado',
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: '#/components/parameters/RecipeId' },
          { $ref: '#/components/parameters/TagIdPath' },
        ],
        responses: {
          204: { description: 'Tag associada ou já existente na receita.' },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
      delete: {
        tags: ['Tags'],
        summary: 'Desassocia uma tag da receita do usuário autenticado',
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: '#/components/parameters/RecipeId' },
          { $ref: '#/components/parameters/TagIdPath' },
        ],
        responses: {
          204: { description: 'Tag desassociada ou vínculo já inexistente.' },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
    },
};
