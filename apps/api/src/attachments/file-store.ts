import { createReadStream, createWriteStream } from 'node:fs';
import { mkdir, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { type Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { Inject, Injectable, PayloadTooLargeException } from '@nestjs/common';
import { ENV } from '../config/config.module.js';
import type { Env } from '../config/env.js';

/** Uploaded files on disk, each named by an id we chose, never by what the user sent. */
@Injectable()
export class FileStore {
  private readonly folder: string;
  private readonly limit: number;

  constructor(@Inject(ENV) env: Env) {
    this.folder = resolve(env.DATA_DIR, 'attachments');
    this.limit = env.ATTACHMENT_LIMIT_MB * 1024 * 1024;
  }

  /** Writes the stream as it arrives and returns its size. */
  async save(id: string, source: Readable): Promise<number> {
    await mkdir(this.folder, { recursive: true });
    const { limit } = this;
    let size = 0;
    const measure = new Transform({
      transform(chunk: Buffer, _encoding, done) {
        size += chunk.length;
        if (size <= limit) done(null, chunk);
        else {
          const megabytes = limit / 1024 / 1024;
          done(new PayloadTooLargeException(`Files can be ${megabytes} MB at most`));
        }
      },
    });
    try {
      await pipeline(source, measure, createWriteStream(this.path(id)));
    } catch (error) {
      await this.remove(id);
      throw error;
    }
    return size;
  }

  read(id: string): Readable {
    return createReadStream(this.path(id));
  }

  remove(id: string): Promise<void> {
    return rm(this.path(id), { force: true });
  }

  private path(id: string): string {
    return join(this.folder, id);
  }
}
