import { createReadStream } from "node:fs";
import { access, mkdir, unlink, writeFile } from "node:fs/promises";
import { dirname, resolve, sep } from "node:path";
import type { Readable } from "node:stream";
import { getEnv } from "@/server/env";
import type { StorageAdapter } from "@/server/adapters/storage/storage-adapter";

/**
 * Local-disk storage under STORAGE_LOCAL_ROOT (never inside public/).
 * Keys are server-generated UUID paths like `2026/<uuid>.pdf`; the client
 * file name is never used as a path.
 */
export class LocalStorageAdapter implements StorageAdapter {
  private root(): string {
    return resolve(getEnv().STORAGE_LOCAL_ROOT);
  }

  private resolveKey(key: string): string {
    const root = this.root();
    const target = resolve(root, key);
    if (target !== root && !target.startsWith(root + sep)) {
      throw new Error("Invalid storage key");
    }
    return target;
  }

  async put(key: string, data: Buffer | Uint8Array): Promise<void> {
    const target = this.resolveKey(key);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, data);
  }

  async getStream(key: string): Promise<Readable> {
    return createReadStream(this.resolveKey(key));
  }

  async delete(key: string): Promise<void> {
    try {
      await unlink(this.resolveKey(key));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        throw error;
      }
    }
  }

  async exists(key: string): Promise<boolean> {
    try {
      await access(this.resolveKey(key));
      return true;
    } catch {
      return false;
    }
  }
}

let cachedAdapter: StorageAdapter | null = null;

/** The single storage entry point. Never call `fs` for uploads/downloads elsewhere. */
export function getStorageAdapter(): StorageAdapter {
  if (!cachedAdapter) {
    cachedAdapter = new LocalStorageAdapter();
  }
  return cachedAdapter;
}
