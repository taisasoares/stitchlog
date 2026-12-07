import { Request, Response } from 'express';
import { AppError } from '../errors/AppError';
import { FIELD_LIMITS } from '../limits';
import { getAuthenticatedUserId } from '../http/auth-user';
import { parseId } from '../http/ids';
import { CreateUserInput, UpdateUserInput, UsersService } from './users.service';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type UsersUseCases = Pick<
  UsersService,
  'getUserById' | 'createUser' | 'updateUser' | 'deleteUser'
>;

export class UsersController {
  constructor(private readonly service: UsersUseCases = new UsersService()) {}

  getById = async (req: Request, res: Response): Promise<void> => {
    const user = await this.service.getUserById(
      parseId(req.params.id, 'user'),
      getAuthenticatedUserId(req),
    );
    res.json(user);
  };

  create = async (req: Request, res: Response): Promise<void> => {
    const user = await this.service.createUser(this.validateCreateInput(req.body));
    res.status(201).json(user);
  };

  update = async (req: Request, res: Response): Promise<void> => {
    const user = await this.service.updateUser(
      parseId(req.params.id, 'user'),
      getAuthenticatedUserId(req),
      this.validateUpdateInput(req.body),
    );
    res.json(user);
  };

  remove = async (req: Request, res: Response): Promise<void> => {
    await this.service.deleteUser(
      parseId(req.params.id, 'user'),
      getAuthenticatedUserId(req),
      this.readCurrentPassword(req.body),
    );
    res.status(204).send();
  };

  private readCurrentPassword(body: unknown): string | undefined {
    const value = (body as Record<string, unknown> | undefined)?.currentPassword;
    return typeof value === 'string' ? value : undefined;
  }

  private validateCreateInput(body: unknown): CreateUserInput {
    const input = this.readCommonInput(body);
    const password = this.readPassword(input.password, true);
    return { name: input.name, email: input.email, password };
  }

  private validateUpdateInput(body: unknown): UpdateUserInput {
    const input = this.readCommonInput(body);
    const password = this.readPassword(input.password, false);
    const currentPassword = this.readCurrentPassword(body);
    return {
      name: input.name,
      email: input.email,
      ...(password === undefined ? {} : { password }),
      ...(currentPassword === undefined ? {} : { currentPassword }),
    };
  }

  private readCommonInput(body: unknown): { name: string; email: string; password: unknown } {
    if (!body || typeof body !== 'object') {
      throw this.invalidUserDataError();
    }

    const { name, email, password } = body as Record<string, unknown>;
    if (
      typeof name !== 'string'
      || name.trim().length === 0
      || name.trim().length > FIELD_LIMITS.userName
      || typeof email !== 'string'
      || email.trim().length > FIELD_LIMITS.email
      || !EMAIL_PATTERN.test(email.trim())
    ) {
      throw this.invalidUserDataError();
    }

    return { name: name.trim(), email: email.trim(), password };
  }

  private readPassword(value: unknown, required: true): string;
  private readPassword(value: unknown, required: false): string | undefined;
  private readPassword(value: unknown, required: boolean): string | undefined {
    if (value === undefined && !required) return undefined;
    if (
      typeof value !== 'string'
      || value.length < FIELD_LIMITS.passwordMinLength
      || Buffer.byteLength(value, 'utf8') > FIELD_LIMITS.passwordMaxBytes
    ) {
      throw new AppError(
        'A senha deve ter pelo menos 8 caracteres e no máximo 72 bytes.',
        400,
        'INVALID_PASSWORD',
      );
    }
    return value;
  }

  private invalidUserDataError(): AppError {
    return new AppError('Nome e e-mail válidos são obrigatórios.', 400, 'INVALID_USER_DATA');
  }
}
