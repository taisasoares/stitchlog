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
          429: {
            description: 'Três tentativas seguidas com credenciais inválidas: bloqueio de 15 minutos para o mesmo e-mail e IP. Os segundos restantes vêm no cabeçalho `Retry-After` e em `error.details.retryAfterSeconds`.',
            content: errorContent,
          },
          500: internalError,
        },
      },
    },
};
