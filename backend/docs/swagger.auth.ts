import { errorContent, internalError } from './swagger.shared';

export const authPaths = {
    '/api/login': {
      post: {
        tags: ['Authentication'],
        summary: 'Autentica um usuário',
        description: 'Retorna um JWT que pode ser informado no botão Authorize do Swagger UI.',
        requestBody: {
          required: true,
          content: {
            'application/json': { schema: { $ref: '#/components/schemas/LoginRequest' } },
          },
        },
        responses: {
          200: {
            description: 'Login realizado com sucesso.',
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/LoginResponse' } },
            },
          },
          400: { description: 'E-mail ou senha não foram informados corretamente.', content: errorContent },
          401: { description: 'Credenciais inválidas.', content: errorContent },
          500: internalError,
        },
      },
    },
};
