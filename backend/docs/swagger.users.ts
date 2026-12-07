const tags = ['Users'];
const security = [{ bearerAuth: [] }];
const parameters = [{
  name: 'id',
  in: 'path',
  required: true,
  description: 'ID da própria conta; o de outra pessoa responde 404.',
  schema: { type: 'integer', format: 'int32', minimum: 1 },
}];
const response = (name: string) => ({ $ref: `#/components/responses/${name}` });
const body = (schema: string) => ({
  required: true,
  content: { 'application/json': { schema: { $ref: `#/components/schemas/${schema}` } } },
});
const user = (description: string) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/PublicUser' } } },
});

const wrongPassword = { description: 'Senha atual ausente ou incorreta.' };
export const userPaths = {
  '/api/users': {
    post: {
      tags,
      summary: 'Cadastra uma conta',
      requestBody: body('UserCreateInput'),
      responses: {
        201: user('Conta criada.'),
        400: response('BadRequest'),
        409: response('Conflict'),
        500: response('InternalServerError'),
      },
    },
  },
  '/api/users/{id}': {
    get: {
      tags,
      summary: 'Consulta a própria conta',
      security,
      parameters,
      responses: {
        200: user('Conta encontrada.'),
        400: response('BadRequest'),
        401: response('Unauthorized'),
        404: response('NotFound'),
        500: response('InternalServerError'),
      },
    },
    put: {
      tags,
      summary: 'Atualiza a própria conta',
      description: 'Sem `password`, a senha é mantida. Trocar o e-mail ou a senha exige `currentPassword`.',
      security,
      parameters,
      requestBody: body('UserUpdateInput'),
      responses: {
        200: user('Conta atualizada.'),
        400: response('BadRequest'),
        401: response('Unauthorized'),
        403: wrongPassword,
        404: response('NotFound'),
        409: response('Conflict'),
        500: response('InternalServerError'),
      },
    },
    delete: {
      tags,
      summary: 'Exclui a própria conta',
      description: 'Apaga também as receitas, os catálogos, as execuções e as imagens. Não há como desfazer.',
      security,
      parameters,
      requestBody: body('UserDeleteInput'),
      responses: {
        204: { description: 'Conta excluída.' },
        400: response('BadRequest'),
        401: response('Unauthorized'),
        403: wrongPassword,
        404: response('NotFound'),
        500: response('InternalServerError'),
      },
    },
  },
};

const fields = {
  name: { type: 'string', minLength: 1, maxLength: 100, example: 'Taisa' },
  email: { type: 'string', format: 'email', maxLength: 200, example: 'taisa@example.com' },
  password: { type: 'string', format: 'password', minLength: 8, description: 'Até 72 bytes.' },
};

const currentPassword = { type: 'string', format: 'password' };

export const userSchemas = {
  UserCreateInput: { type: 'object', required: ['name', 'email', 'password'], properties: fields },
  UserUpdateInput: {
    type: 'object',
    required: ['name', 'email'],
    properties: { ...fields, currentPassword },
  },
  UserDeleteInput: { type: 'object', required: ['currentPassword'], properties: { currentPassword } },
};
