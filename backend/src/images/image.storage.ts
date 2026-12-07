import { randomUUID } from 'node:crypto';
import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadRecipeImageDir } from '../config';

export class ImageStorage {
  constructor(private readonly directory = loadRecipeImageDir()) {}

  async write(buffer: Buffer, extension: string): Promise<string> {
    await mkdir(this.directory, { recursive: true });
    const filename = `${randomUUID()}.${extension}`;
    await writeFile(this.resolve(filename), buffer, { flag: 'wx' });
    return filename;
  }

  async read(filename: string): Promise<Buffer> {
    return readFile(this.resolve(filename));
  }

  async delete(filename: string): Promise<void> {
    try {
      await unlink(this.resolve(filename));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error;
    }
  }

  private resolve(filename: string): string {
    if (path.basename(filename) !== filename) throw new Error('Nome de arquivo inválido.');
    return path.join(this.directory, filename);
  }
}
