import { AppError } from '../errors/AppError';
import { deletedAccountError } from '../errors/deletedAccountError';
import { isForeignKeyViolation, isUniqueViolation } from '../errors/pg-errors';
import { NamedCatalogRepository } from './named-catalog.repository';
import { NamedItem } from './named-item';

export interface NamedInput {
  name: string;
}

export type NamedCatalogData<T extends NamedItem> = Pick<
  NamedCatalogRepository<T>,
  'findAll' | 'findById' | 'findByName' | 'create' | 'update' | 'delete' | 'reorder'
>;

export interface CatalogRules {
  userForeignKey: string;
  uniqueNameIndex: string;
  notFound: () => AppError;
  duplicateName: () => AppError;
}

export class NamedCatalogService<
  T extends NamedItem,
  R extends NamedCatalogData<T> = NamedCatalogData<T>,
> {
  constructor(
    protected readonly repository: R,
    private readonly rules: CatalogRules,
  ) {}

  async list(userId: number): Promise<T[]> {
    return this.repository.findAll(userId);
  }

  async get(id: number, userId: number): Promise<T> {
    const item = await this.repository.findById(id, userId);
    if (!item) throw this.rules.notFound();
    return item;
  }

  async create(userId: number, input: NamedInput): Promise<T> {
    const name = input.name.trim();
    await this.ensureNameAvailable(name, userId);

    try {
      return await this.repository.create(userId, { name });
    } catch (error) {
      this.rethrowWriteError(error);
    }
  }

  async update(id: number, userId: number, input: NamedInput): Promise<T> {
    await this.get(id, userId);
    const name = input.name.trim();
    await this.ensureNameAvailable(name, userId, id);

    try {
      const item = await this.repository.update(id, userId, { name });
      if (!item) throw this.rules.notFound();
      return item;
    } catch (error) {
      this.rethrowWriteError(error);
    }
  }

  async reorder(userId: number, ids: number[]): Promise<void> {
    if (!await this.repository.reorder(userId, ids)) {
      throw new AppError(
        'A lista mudou desde que foi carregada. Recarregue e ordene novamente.',
        409,
        'CATALOG_ORDER_OUTDATED',
      );
    }
  }

  async delete(id: number, userId: number): Promise<void> {
    const deleted = await this.repository.delete(id, userId);
    if (!deleted) throw this.rules.notFound();
  }

  protected rethrowWriteError(error: unknown): never {
    if (isForeignKeyViolation(error, this.rules.userForeignKey)) throw deletedAccountError();
    if (isUniqueViolation(error, this.rules.uniqueNameIndex)) throw this.rules.duplicateName();
    throw error;
  }

  private async ensureNameAvailable(name: string, userId: number, currentId?: number) {
    const existing = await this.repository.findByName(name, userId);
    if (existing && existing.id !== currentId) throw this.rules.duplicateName();
  }
}
