import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from '../src/http/pagination';
export const errorContent = {
  'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } },
};
export const internalError = { $ref: '#/components/responses/InternalServerError' };

export const catalogOrderPath = (tag: string, plural: string) => ({
  put: {
    tags: [tag],
    summary: `Grava a ordem em que ${plural} aparecem`,
    description: 'Envie os IDs de todos os itens da conta, sem repetição, na nova ordem.',
    security: [{ bearerAuth: [] }],
    requestBody: {
      required: true,
      content: {
        'application/json': {
          schema: {
            type: 'object',
            required: ['ids'],
            properties: {
              ids: { type: 'array', items: { type: 'integer', format: 'int32' }, example: [3, 1, 2] },
            },
          },
        },
      },
    },
    responses: {
      204: { description: 'Ordem gravada.' },
      400: { $ref: '#/components/responses/BadRequest' },
      401: { $ref: '#/components/responses/Unauthorized' },
      409: { $ref: '#/components/responses/Conflict' },
      500: internalError,
    },
  },
});

export const pageParameters = [
  {
    in: 'query',
    name: 'limit',
    schema: { type: 'integer', minimum: 1, maximum: MAX_PAGE_SIZE, default: DEFAULT_PAGE_SIZE },
  },
  { in: 'query', name: 'offset', schema: { type: 'integer', minimum: 0, default: 0 } },
];

export const pageSchema = (item: string, extra: Record<string, object> = {}) => ({
  type: 'object',
  required: ['items', 'total', ...Object.keys(extra)],
  properties: {
    items: { type: 'array', items: { $ref: `#/components/schemas/${item}` } },
    total: { type: 'integer', minimum: 0, description: 'Total com os mesmos filtros.' },
    ...extra,
  },
});
