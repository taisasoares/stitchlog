import { Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { getAuthenticatedUserId } from '../http/auth-user';
import { parseId } from '../http/ids';
import { MAX_INTEGER } from '../limits';
import { NamedCatalogService, NamedInput } from './named-catalog.service';
import { NamedItem } from './named-item';

export type NamedCatalogUseCases = Pick<
  NamedCatalogService<NamedItem>,
  'list' | 'get' | 'create' | 'update' | 'delete' | 'reorder'
>;

export interface CatalogInputRules {
  resource: 'category' | 'tag' | 'material';
  maxNameLength: number;
  invalidData: () => AppError;
}

export class NamedCatalogController<S extends NamedCatalogUseCases> {
  constructor(
    protected readonly service: S,
    private readonly rules: CatalogInputRules,
  ) {}

  getAll = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.service.list(getAuthenticatedUserId(req)));
  };

  getById = async (req: Request, res: Response): Promise<void> => {
    res.json(await this.service.get(this.itemId(req), getAuthenticatedUserId(req)));
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const item = await this.service.create(getAuthenticatedUserId(req), this.parseName(req.body));
    res.status(201).json(item);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const item = await this.service.update(
      this.itemId(req),
      getAuthenticatedUserId(req),
      this.parseName(req.body),
    );
    res.json(item);
  };

  reorder = async (req: Request, res: Response): Promise<void> => {
    await this.service.reorder(getAuthenticatedUserId(req), this.parseOrder(req.body));
    res.status(204).send();
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.service.delete(this.itemId(req), getAuthenticatedUserId(req));
    res.status(204).send();
  };

  private itemId(req: Request): number {
    return parseId(req.params.id, this.rules.resource);
  }

  private parseOrder(body: unknown): number[] {
    const { ids } = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const valid = Array.isArray(ids)
      && ids.every((id) => Number.isInteger(id) && id > 0 && id <= MAX_INTEGER)
      && new Set(ids).size === ids.length;
    if (!valid) {
      throw new AppError(
        'Informe em `ids` a nova ordem, sem repetições.',
        400,
        'INVALID_CATALOG_ORDER',
      );
    }
    return ids;
  }

  private parseName(body: unknown): NamedInput {
    const { name } = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
    const trimmed = typeof name === 'string' ? name.trim() : '';
    if (!trimmed || trimmed.length > this.rules.maxNameLength) throw this.rules.invalidData();
    return { name: trimmed };
  }
}
