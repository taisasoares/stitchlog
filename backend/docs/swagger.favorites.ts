export const favoritePaths = {
    '/api/users/{userId}/favorites': {
      get: {
        tags: ['Favorites'],
        summary: 'Lista as próprias receitas favoritas',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/UserIdPath' }],
        responses: {
          200: {
            description: 'Receitas favoritas retornadas com sucesso.',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/Recipe' } },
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
    '/api/users/{userId}/favorites/{recipeId}': {
      post: {
        tags: ['Favorites'],
        summary: 'Adiciona uma receita aos próprios favoritos',
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: '#/components/parameters/UserIdPath' },
          { $ref: '#/components/parameters/RecipeId' },
        ],
        responses: {
          204: { description: 'Receita adicionada aos favoritos.' },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
          409: { $ref: '#/components/responses/Conflict' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
      delete: {
        tags: ['Favorites'],
        summary: 'Remove uma receita dos próprios favoritos',
        security: [{ bearerAuth: [] }],
        parameters: [
          { $ref: '#/components/parameters/UserIdPath' },
          { $ref: '#/components/parameters/RecipeId' },
        ],
        responses: {
          204: { description: 'Receita removida dos favoritos.' },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
    },
};
