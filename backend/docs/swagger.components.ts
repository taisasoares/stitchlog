import { contentSchemas } from './swagger.content';
import { executionSchemas } from './swagger.executions';
import { userSchemas } from './swagger.users';

export const components = {
  securitySchemes: {
    bearerAuth: {
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      description: 'Informe somente o JWT retornado pelo endpoint de login.',
    },
  },
  responses: {
    BadRequest: {
      description: 'Parâmetros ou dados inválidos.',
      content: {
        'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
      },
    },
    Unauthorized: {
      description: 'Autenticação obrigatória.',
      content: {
        'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
      },
    },
    NotFound: {
      description: 'Recurso inexistente ou pertencente a outro usuário.',
      content: {
        'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
      },
    },
    Conflict: {
      description: 'A operação conflita com os dados existentes.',
      content: {
        'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
      },
    },
    PayloadTooLarge: {
      description: 'O arquivo ou o corpo enviado excede o limite permitido.',
      content: {
        'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
      },
    },
    InternalServerError: {
      description: 'Erro interno inesperado no servidor.',
      content: {
        'application/json': {
          schema: { $ref: '#/components/schemas/ErrorResponse' },
        },
      },
    },
  },
  parameters: {
    RecipeImageRecipeId: {
      name: 'id',
      in: 'path',
      required: true,
      description: 'ID inteiro positivo da receita.',
      schema: { type: 'integer', format: 'int32', minimum: 1, maximum: 2147483647 },
    },
    UserIdPath: {
      name: 'userId',
      in: 'path',
      required: true,
      description: 'ID inteiro positivo do usuário.',
      schema: { type: 'integer', format: 'int32', minimum: 1, maximum: 2147483647 },
    },
    TagId: {
      name: 'id',
      in: 'path',
      required: true,
      description: 'ID inteiro positivo da tag.',
      schema: { type: 'integer', format: 'int32', minimum: 1, maximum: 2147483647 },
    },
    TagIdPath: {
      name: 'tagId',
      in: 'path',
      required: true,
      description: 'ID inteiro positivo da tag.',
      schema: { type: 'integer', format: 'int32', minimum: 1, maximum: 2147483647 },
    },
    RecipeId: {
      name: 'recipeId',
      in: 'path',
      required: true,
      description: 'ID inteiro positivo da receita.',
      schema: { type: 'integer', format: 'int32', minimum: 1, maximum: 2147483647 },
    },
    MaterialId: {
      name: 'id',
      in: 'path',
      required: true,
      description: 'ID inteiro positivo do material.',
      schema: { type: 'integer', format: 'int32', minimum: 1, maximum: 2147483647 },
    },
    MaterialIdPath: {
      name: 'materialId',
      in: 'path',
      required: true,
      description: 'ID inteiro positivo do material.',
      schema: { type: 'integer', format: 'int32', minimum: 1, maximum: 2147483647 },
    },
    ExecutionId: {
      name: 'id',
      in: 'path',
      required: true,
      description: 'ID inteiro positivo da execução.',
      schema: { type: 'integer', format: 'int32', minimum: 1, maximum: 2147483647 },
    },
  },
  schemas: {
    RecipeImageUploadResponse: {
      type: 'object',
      required: ['image_url'],
      properties: {
        image_url: { type: 'string', example: '/api/recipes/1/image' },
      },
    },
    ExecutionProgress: {
      type: 'object',
      required: ['execution_id', 'completed_items', 'total_items', 'progress'],
      properties: {
        execution_id: { type: 'integer', format: 'int32', example: 1 },
        completed_items: { type: 'integer', minimum: 0, example: 2 },
        total_items: { type: 'integer', minimum: 0, example: 5 },
        progress: { type: 'integer', minimum: 0, maximum: 100, nullable: true, example: 40 },
      },
    },
    ExecutionCreateInput: {
      type: 'object',
      required: ['recipeId'],
      properties: {
        recipeId: {
          type: 'integer', format: 'int32', minimum: 1, maximum: 2147483647, example: 1,
        },
      },
    },
    Execution: {
      type: 'object',
      required: [
        'id', 'recipe_id', 'recipe_title', 'status',
        'progress', 'version_id', 'revision', 'started_at', 'updated_at', 'completed_at',
      ],
      properties: {
        id: { type: 'integer', format: 'int32', example: 1 },
        recipe_id: { type: 'integer', format: 'int32', example: 1 },
        recipe_title: { type: 'string', example: 'Amigurumi de coelho' },
        status: {
          type: 'string',
          enum: ['in_progress', 'completed'],
        },
        progress: {
          type: 'integer', minimum: 0, maximum: 100, nullable: true, example: 50,
          description: 'Nulo enquanto houver repetição de carreiras em aberto.',
        },
        version_id: {
          type: 'integer', description: 'Versão do passo a passo acompanhada.',
        },
        revision: { type: 'integer', minimum: 0 },
        started_at: { type: 'string', format: 'date-time' },
        updated_at: { type: 'string', format: 'date-time' },
        completed_at: { type: 'string', format: 'date-time', nullable: true },
      },
    },
    MaterialInput: {
      type: 'object',
      required: ['name'],
      properties: {
        name: { type: 'string', minLength: 1, maxLength: 120, example: 'Fio de algodão' },
      },
    },
    Material: {
      type: 'object',
      required: ['id', 'name'],
      properties: {
        id: { type: 'integer', format: 'int32', example: 1 },
        name: { type: 'string', example: 'Fio de algodão' },
      },
    },
    RecipeMaterialInput: {
      type: 'object',
      properties: {
        quantity: {
          type: 'integer',
          format: 'int32',
          nullable: true,
          minimum: 1,
          maximum: 2147483647,
          example: 3,
        },
        notes: { type: 'string', nullable: true, maxLength: 300, example: 'azul' },
      },
    },
    RecipeMaterialCreateInput: {
      allOf: [
        { $ref: '#/components/schemas/RecipeMaterialInput' },
        {
          type: 'object',
          required: ['materialId'],
          properties: {
            materialId: {
              type: 'integer',
              format: 'int32',
              minimum: 1,
              maximum: 2147483647,
              example: 1,
            },
          },
        },
      ],
    },
    RecipeMaterial: {
      type: 'object',
      required: ['id', 'name', 'quantity', 'notes', 'position'],
      properties: {
        id: { type: 'integer', format: 'int32', example: 1 },
        name: { type: 'string', example: 'Fio de algodão' },
        quantity: { type: 'integer', nullable: true, example: 3 },
        notes: { type: 'string', nullable: true, example: 'azul' },
        position: { type: 'integer', minimum: 1, example: 1 },
      },
    },
    TagInput: {
      type: 'object',
      required: ['name'],
      properties: {
        name: {
          type: 'string',
          minLength: 1,
          maxLength: 80,
          pattern: '.*\\S.*',
          example: 'Presente',
        },
      },
    },
    Tag: {
      type: 'object',
      required: ['id', 'name'],
      properties: {
        id: { type: 'integer', format: 'int32', example: 1 },
        name: { type: 'string', example: 'Presente' },
      },
    },
    CategoryInput: {
      type: 'object',
      required: ['name'],
      properties: {
        name: {
          type: 'string',
          minLength: 1,
          maxLength: 100,
          pattern: '.*\\S.*',
          example: 'Amigurumi',
        },
      },
    },
    Category: {
      type: 'object',
      required: ['id', 'name'],
      properties: {
        id: { type: 'integer', format: 'int32', example: 1 },
        name: { type: 'string', example: 'Amigurumi' },
      },
    },
    ...contentSchemas,
    ...executionSchemas,
    ...userSchemas,
    RecipeInput: {
      type: 'object',
      required: ['title', 'difficulty'],
      description: 'Tudo é gravado em uma única transação. `tagIds`, `materials` e `content` ausentes '
        + 'não são alterados; no PUT, `description` e `categoryId` ausentes ficam vazios.',
      properties: {
        tagIds: {
          type: 'array',
          maxItems: 100,
          uniqueItems: true,
          items: { type: 'integer', minimum: 1 },
          description: 'Substitui as tags da receita.',
        },
        materials: {
          type: 'array',
          maxItems: 200,
          description: 'Substitui os materiais da receita; a ordem da lista é preservada.',
          items: {
            type: 'object',
            required: ['materialId'],
            properties: {
              materialId: { type: 'integer', minimum: 1 },
              quantity: { type: 'integer', minimum: 1, nullable: true },
              notes: { type: 'string', maxLength: 300, nullable: true },
            },
          },
        },
        content: { $ref: '#/components/schemas/RecipeContentInput' },
        title: {
          type: 'string',
          minLength: 1,
          maxLength: 200,
          pattern: '.*\\S.*',
          example: 'Amigurumi de coelho',
        },
        description: {
          type: 'string',
          nullable: true,
          maxLength: 5000,
          example: 'Receita de amigurumi para iniciantes.',
        },
        difficulty: {
          type: 'string',
          enum: ['Iniciante', 'Intermediário', 'Avançado'],
          example: 'Iniciante',
        },
        categoryId: {
          type: 'integer',
          format: 'int32',
          nullable: true,
          minimum: 1,
          maximum: 2147483647,
          example: 1,
          description: 'Categoria do próprio usuário; omitida ou nula = sem categoria.',
        },
      },
    },
    Recipe: {
      type: 'object',
      required: [
        'id',
        'title',
        'description',
        'difficulty',
        'category_id',
        'category',
        'created_at',
      ],
      properties: {
        id: { type: 'integer', example: 1 },
        title: { type: 'string', example: 'Amigurumi de coelho' },
        description: {
          type: 'string',
          nullable: true,
          maxLength: 5000,
          example: 'Receita de amigurumi para iniciantes.',
        },
        difficulty: {
          type: 'string',
          enum: ['Iniciante', 'Intermediário', 'Avançado'],
          example: 'Iniciante',
        },
        category_id: { type: 'integer', format: 'int32', nullable: true, example: 1 },
        category: { type: 'string', nullable: true, example: 'Amigurumi' },
        created_at: { type: 'string', format: 'date-time' },
      },
    },
    TrashedRecipe: {
      allOf: [
        { $ref: '#/components/schemas/Recipe' },
        {
          type: 'object',
          required: ['deleted_at'],
          properties: { deleted_at: { type: 'string', format: 'date-time' } },
        },
      ],
    },
    LoginRequest: {
      type: 'object',
      required: ['email', 'password'],
      properties: {
        email: {
          type: 'string',
          format: 'email',
          example: 'taisa@example.com',
        },
        password: {
          type: 'string',
          format: 'password',
          minLength: 1,
          example: 'stitchlog123',
        },
      },
    },
    PublicUser: {
      type: 'object',
      required: ['id', 'name', 'email', 'created_at'],
      properties: {
        id: { type: 'integer', format: 'int32', example: 1 },
        name: { type: 'string', example: 'Taisa' },
        email: { type: 'string', format: 'email', example: 'taisa@example.com' },
        created_at: { type: 'string', format: 'date-time' },
      },
    },
    LoginResponse: {
      type: 'object',
      required: ['token', 'user'],
      properties: {
        token: {
          type: 'string',
          description: 'JWT usado no esquema bearerAuth.',
          example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
        },
        user: { $ref: '#/components/schemas/PublicUser' },
      },
    },
    ErrorResponse: {
      type: 'object',
      required: ['error'],
      properties: {
        error: {
          type: 'object',
          required: ['code', 'message'],
          properties: {
            code: { type: 'string', example: 'RECIPE_NOT_FOUND' },
            message: { type: 'string', example: 'Receita não encontrada.' },
            details: {
              type: 'array',
              description: 'Presente em `INVALID_RECIPE_CONTENT`: campos com problema.',
              items: {
                type: 'object',
                properties: { path: { type: 'string' }, message: { type: 'string' } },
              },
            },
          },
        },
      },
    },
  },
};
