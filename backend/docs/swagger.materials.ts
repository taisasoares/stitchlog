import { catalogOrderPath } from './swagger.shared';

export const materialPaths = {
    '/api/materials': {
      get: {
        tags: ['Materials'],
        summary: 'Lista os materiais do usuário autenticado',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Lista de materiais retornada com sucesso.',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Material' } },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
      post: {
        tags: ['Materials'],
        summary: 'Cadastra um material',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/MaterialInput' } },
          },
        },
        responses: {
          201: {
            description: 'Material criado.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Material' } },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          409: { $ref: '#/components/responses/Conflict' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
    },
    '/api/materials/order': catalogOrderPath('Materials', 'os materiais'),
    '/api/materials/{id}': {
      get: {
        tags: ['Materials'],
        summary: 'Consulta um material pelo ID',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/MaterialId' }],
        responses: {
          200: {
            description: 'Material encontrado.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Material' } },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
          401: { $ref: '#/components/responses/Unauthorized' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
      put: {
        tags: ['Materials'],
        summary: 'Atualiza um material preservando seus vínculos',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/MaterialId' }],
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/MaterialInput' } },
          },
        },
        responses: {
          200: {
            description: 'Material atualizado.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/Material' } },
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
        tags: ['Materials'],
        summary: 'Exclui um material sem vínculos com receitas',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/MaterialId' }],
        responses: {
          204: { description: 'Material excluído.' },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
          409: { $ref: '#/components/responses/Conflict' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
    },
    '/api/recipes/{recipeId}/materials': {
      get: {
        tags: ['Materials'],
        summary: 'Lista os materiais de uma receita, na ordem definida',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/RecipeId' }],
        responses: {
          200: {
            description: 'Materiais da receita retornados com sucesso.',
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: { $ref: '#/components/schemas/RecipeMaterial' },
                },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
          401: { $ref: '#/components/responses/Unauthorized' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
      post: {
        tags: ['Materials'],
        summary: 'Vincula um material à receita do usuário autenticado',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/RecipeId' }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RecipeMaterialCreateInput' },
            },
          },
        },
        responses: {
          201: {
            description: 'Material vinculado à receita.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/RecipeMaterial' } },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
          409: { $ref: '#/components/responses/Conflict' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
    },
    '/api/recipes/{recipeId}/materials/{materialId}': {
      put: {
        tags: ['Materials'],
        summary: 'Atualiza quantidade e observações do material na receita',
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: '#/components/parameters/RecipeId' },
          { $ref: '#/components/parameters/MaterialIdPath' },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RecipeMaterialInput' },
            },
          },
        },
        responses: {
          200: {
            description: 'Dados do material na receita atualizados.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/RecipeMaterial' } },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
      delete: {
        tags: ['Materials'],
        summary: 'Desvincula um material da receita do usuário autenticado',
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: '#/components/parameters/RecipeId' },
          { $ref: '#/components/parameters/MaterialIdPath' },
        ],
        responses: {
          204: { description: 'Material desvinculado ou vínculo já inexistente.' },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
    },
};
