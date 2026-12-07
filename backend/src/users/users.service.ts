import bcrypt from 'bcrypt';
import { AppError } from '../errors/AppError';
import { isUniqueViolation } from '../errors/pg-errors';
import { userNotFoundError } from '../errors/not-found';
import { deleteImageFiles } from '../images/image-files';
import { ImageStorage } from '../images/image.storage';
import { RecipeImagesRepository } from '../recipe-images/recipe-images.repository';
import { PublicUserData, User } from './users.entity';
import {
  CreateUserData,
  UpdateUserData,
  UsersRepository,
} from './users.repository';

const PASSWORD_SALT_ROUNDS = 12;

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
}

export interface UpdateUserInput {
  name: string;
  email: string;
  password?: string;
  currentPassword?: string;
}

type UsersDataSource = Pick<
  UsersRepository,
  'findById' | 'findByEmail' | 'create' | 'update' | 'delete'
>;

type PasswordHasher = (password: string, saltRounds: number) => Promise<string>;
type RecipeImagesDataSource = Pick<RecipeImagesRepository, 'findFilenamesByUserId'>;
type ImageStorageDataSource = Pick<ImageStorage, 'delete'>;
type PasswordVerifier = (password: string, hash: string) => Promise<boolean>;

export class UsersService {
  constructor(
    private readonly repository: UsersDataSource = new UsersRepository(),
    private readonly hashPassword: PasswordHasher = bcrypt.hash,
    private readonly imagesRepository: RecipeImagesDataSource = new RecipeImagesRepository(),
    private readonly imageStorage: ImageStorageDataSource = new ImageStorage(),
    private readonly verifyPassword: PasswordVerifier = bcrypt.compare,
  ) {}

  async getUserById(id: number, authenticatedUserId: number): Promise<PublicUserData> {
    const user = await this.findOwnAccount(id, authenticatedUserId);
    return user.toPublicData();
  }

  async createUser(input: CreateUserInput): Promise<PublicUserData> {
    const email = this.normalizeEmail(input.email);
    await this.ensureEmailAvailable(email);

    const data: CreateUserData = {
      name: input.name.trim(),
      email,
      passwordHash: await this.hashPassword(input.password, PASSWORD_SALT_ROUNDS),
    };

    try {
      const user = await this.repository.create(data);
      return user.toPublicData();
    } catch (error) {
      this.rethrowDuplicateEmail(error);
      throw error;
    }
  }

  async updateUser(
    id: number,
    authenticatedUserId: number,
    input: UpdateUserInput,
  ): Promise<PublicUserData> {
    const current = await this.findOwnAccount(id, authenticatedUserId);

    const email = this.normalizeEmail(input.email);
    if (input.password !== undefined || email !== this.normalizeEmail(current.getEmail())) {
      await this.assertCurrentPassword(current, input.currentPassword);
    }
    await this.ensureEmailAvailable(email, id);

    const data: UpdateUserData = {
      name: input.name.trim(),
      email,
    };

    if (input.password !== undefined) {
      data.passwordHash = await this.hashPassword(input.password, PASSWORD_SALT_ROUNDS);
    }

    try {
      const user = await this.repository.update(id, data);
      if (!user) throw userNotFoundError();
      return user.toPublicData();
    } catch (error) {
      this.rethrowDuplicateEmail(error);
      throw error;
    }
  }

  async deleteUser(
    id: number,
    authenticatedUserId: number,
    currentPassword?: string,
  ): Promise<void> {
    const user = await this.findOwnAccount(id, authenticatedUserId);
    await this.assertCurrentPassword(user, currentPassword);
    const filenames = await this.imagesRepository.findFilenamesByUserId(id);
    const deleted = await this.repository.delete(id);
    if (!deleted) throw userNotFoundError();
    await deleteImageFiles(this.imageStorage, filenames);
  }

  private async findOwnAccount(id: number, authenticatedUserId: number): Promise<User> {
    const user = id === authenticatedUserId ? await this.repository.findById(id) : null;
    if (!user) throw userNotFoundError();
    return user;
  }

  private async assertCurrentPassword(user: User, password?: string): Promise<void> {
    if (!password || !await this.verifyPassword(password, user.getPasswordHash())) {
      throw new AppError('Senha atual incorreta.', 403, 'CURRENT_PASSWORD_INVALID');
    }
  }

  private async ensureEmailAvailable(email: string, currentUserId?: number): Promise<void> {
    const existingUser = await this.repository.findByEmail(email);
    if (existingUser && existingUser.getId() !== currentUserId) {
      throw this.duplicateEmailError();
    }
  }

  private normalizeEmail(email: string): string {
    return email.trim().toLowerCase();
  }

  private rethrowDuplicateEmail(error: unknown): void {
    if (isUniqueViolation(error, 'users_email_lower_key')) {
      throw this.duplicateEmailError();
    }
  }

  private duplicateEmailError(): AppError {
    return new AppError('Este e-mail já está cadastrado.', 409, 'EMAIL_ALREADY_EXISTS');
  }
}
