import { randomUUID } from 'crypto';
import { promises as fs } from 'fs';
import * as path from 'path';
import { Injectable, Logger, NotImplementedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/**
 * Abstracts where uploaded files live. Only the `local` driver (disk under STORAGE_LOCAL_PATH)
 * is implemented; add an S3-compatible driver here behind the same three methods if needed.
 * Callers only ever see opaque storage keys, never filesystem paths.
 */
@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private readonly driver: string;
  private readonly baseDir: string;

  constructor(config: ConfigService) {
    this.driver = config.get<string>('storage.driver') ?? 'local';
    this.baseDir = path.resolve(config.get<string>('storage.localPath') ?? './uploads');
  }

  private assertLocal() {
    if (this.driver !== 'local') {
      throw new NotImplementedException(
        `STORAGE_DRIVER="${this.driver}" is not implemented — only "local" is supported`,
      );
    }
  }

  /** Resolves a key to an absolute path, refusing anything that escapes the storage dir. */
  private resolveKey(key: string): string {
    const full = path.resolve(this.baseDir, key);
    if (!full.startsWith(this.baseDir + path.sep)) throw new Error('Invalid storage key');
    return full;
  }

  /** Stores the uploaded file's bytes and returns its storage key. */
  async saveFile(file: Express.Multer.File, extension = 'pdf'): Promise<string> {
    this.assertLocal();
    const key = `${randomUUID()}.${extension}`;
    await fs.mkdir(this.baseDir, { recursive: true });
    await fs.writeFile(this.resolveKey(key), file.buffer, { mode: 0o600 });
    return key;
  }

  async deleteFile(storagePath: string): Promise<void> {
    this.assertLocal();
    try {
      await fs.rm(this.resolveKey(storagePath), { force: true });
    } catch (err) {
      this.logger.warn(`Could not delete ${storagePath}: ${(err as Error).message}`);
    }
  }

  async getFile(storagePath: string): Promise<Buffer> {
    this.assertLocal();
    return fs.readFile(this.resolveKey(storagePath));
  }
}
