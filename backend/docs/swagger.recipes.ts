import { RECIPE_SORTS } from '../src/recipes/recipes.constants';
import { errorContent, internalError, pageParameters, pageSchema } from './swagger.shared';

export const recipePaths = {
    '/api/recipes': {
      get: {
        tags: ['Recipes'],
        summary: 'Lista as receitas do usuário autenticado',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'query',
            name: 'search',
            schema: { type: 'string', maxLength: 200 },
            description: 'Pesquisa parcial pelo título.',
          },
          {
            in: 'query',
            name: 'categoryId',
            schema: { type: 'integer', minimum: 1 },
            description: 'Filtra pela categoria.',
          },
          {
            in: 'query',
            name: 'difficulty',
            schema: { type: 'string', enum: ['Iniciante', 'Intermediário', 'Avançado'] },
            description: 'Filtra pela dificuldade.',
          },
          {
            in: 'query',
            name: 'tagId',
            schema: { type: 'integer', minimum: 1 },
            description: 'Filtra por uma tag associada.',
          },
          {
            in: 'query',
            name: 'sort',
            schema: { type: 'string', enum: [...RECIPE_SORTS], default: 'recent' },
            description: 'Ordem da lista. Empates ficam com a mais recente primeiro.',
          },
          {
            in: 'query',
            name: 'favorites',
            schema: { type: 'boolean' },
            description: 'Só as favoritas. Sem `sort`, vem a marcada mais recentemente primeiro.',
          },
          ...pageParameters,
        ],
        responses: {
          200: {
            description: 'Uma página de receitas.',
            content: {
              'application/json': {
                schema: pageSchema('Recipe'),
              },
            },
          },
          400: { description: 'Um ou mais filtros são inválidos.', content: errorContent },
          401: { $ref: '#/components/responses/Unauthorized' },
          500: internalError,
        },
      },
      post: {
        tags: ['Recipes'],
        summary: 'Cadastra uma receita',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RecipeInput' },
            },
          },
        },
        responses: {
          201: {
            description: 'Receita criada.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Recipe' },
              },
            },
          },
          400: {
            description: 'Dados da receita inválidos.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          401: {
            description: 'Autenticação obrigatória.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          404: {
            description: 'Categoria, tag ou material não encontrado.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          413: { $ref: '#/components/responses/PayloadTooLarge' },
          500: {
            $ref: '#/components/responses/InternalServerError',
          },
        },
      },
    },
    '/api/recipes/{id}': {
      get: {
        tags: ['Recipes'],
        summary: 'Consulta uma receita pelo ID',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            description: 'ID inteiro positivo da receita.',
            schema: { type: 'integer', format: 'int32', minimum: 1, maximum: 2147483647 },
          },
        ],
        responses: {
          200: {
            description: 'Receita encontrada.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Recipe' },
              },
            },
          },
          400: {
            description: 'ID de receita inválido.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          404: {
            description: 'Receita não encontrada.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
          500: {
            $ref: '#/components/responses/InternalServerError',
          },
        },
      },
      put: {
        tags: ['Recipes'],
        summary: 'Atualiza uma receita do usuário autenticado',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            description: 'ID inteiro positivo da receita.',
            schema: { type: 'integer', format: 'int32', minimum: 1, maximum: 2147483647 },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/RecipeInput' },
            },
          },
        },
        responses: {
          200: {
            description: 'Receita atualizada.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Recipe' },
              },
            },
          },
          400: {
            description: 'ID ou dados da receita inválidos.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          401: {
            description: 'Autenticação obrigatória.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          404: {
            description: 'Receita, categoria, tag ou material não encontrado.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          409: {
            description: 'A receita foi alterada desde que o conteúdo foi carregado.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          413: { $ref: '#/components/responses/PayloadTooLarge' },
          500: {
            $ref: '#/components/responses/InternalServerError',
          },
        },
      },
      delete: {
        tags: ['Recipes'],
        summary: 'Move uma receita para a lixeira',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            description: 'ID inteiro positivo da receita.',
            schema: { type: 'integer', format: 'int32', minimum: 1, maximum: 2147483647 },
          },
        ],
        responses: {
          204: {
            description: 'Receita movida para a lixeira; pode ser restaurada.',
          },
          400: {
            description: 'ID de receita inválido.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          401: {
            description: 'Autenticação obrigatória.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          404: {
            description: 'Receita não encontrada.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/ErrorResponse' },
              },
            },
          },
          500: {
            $ref: '#/components/responses/InternalServerError',
          },
        },
      },
    },
    '/api/recipes/{id}/image': {
      get: {
        tags: ['Recipes'],
        summary: 'Recupera a imagem de uma receita',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/RecipeImageRecipeId' }],
        responses: {
          200: {
            description: 'Imagem retornada com sucesso.',
            content: {
              'image/jpeg': { schema: { type: 'string', format: 'binary' } },
              'image/png': { schema: { type: 'string', format: 'binary' } },
              'image/webp': { schema: { type: 'string', format: 'binary' } },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          404: { $ref: '#/components/responses/NotFound' },
          401: { $ref: '#/components/responses/Unauthorized' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
      put: {
        tags: ['Recipes'],
        summary: 'Envia ou substitui a imagem da própria receita',
        description: 'Aceita JPEG, PNG ou WebP com tamanho máximo de 5 MB.',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/RecipeImageRecipeId' }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['image'],
                properties: {
                  image: { type: 'string', format: 'binary' },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Imagem armazenada com sucesso.',
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/RecipeImageUploadResponse' },
              },
            },
          },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
          413: { $ref: '#/components/responses/PayloadTooLarge' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
      delete: {
        tags: ['Recipes'],
        summary: 'Remove a imagem da própria receita',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/RecipeImageRecipeId' }],
        responses: {
          204: { description: 'A receita ficou sem imagem, mesmo que já não tivesse.' },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
    },
    '/api/trash/recipes': {
      get: {
        tags: ['Trash'],
        summary: 'Lista as receitas da lixeira, da exclusão mais recente à mais antiga',
        security: [{ bearerAuth: [] }],
        responses: {
          200: {
            description: 'Receitas na lixeira.',
            content: {
              'application/json': {
                schema: { type: 'array', items: { $ref: '#/components/schemas/TrashedRecipe' } },
              },
            },
          },
          401: { $ref: '#/components/responses/Unauthorized' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
    },
    '/api/trash/recipes/{id}/restore': {
      post: {
        tags: ['Trash'],
        summary: 'Restaura uma receita da lixeira',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/RecipeImageRecipeId' }],
        responses: {
          204: { description: 'Receita restaurada.' },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
    },
    '/api/trash/recipes/{id}': {
      delete: {
        tags: ['Trash'],
        summary: 'Exclui definitivamente uma receita que está na lixeira',
        description: 'Remove também o passo a passo, os vínculos, os favoritos, as execuções e a imagem. Não há como desfazer.',
        security: [{ bearerAuth: [] }],
        parameters: [{ $ref: '#/components/parameters/RecipeImageRecipeId' }],
        responses: {
          204: { description: 'Receita excluída definitivamente.' },
          400: { $ref: '#/components/responses/BadRequest' },
          401: { $ref: '#/components/responses/Unauthorized' },
          404: { $ref: '#/components/responses/NotFound' },
          500: { $ref: '#/components/responses/InternalServerError' },
        },
      },
    },
};
