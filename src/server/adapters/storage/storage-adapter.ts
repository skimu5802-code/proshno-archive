import type { Readable } from "node:stream";

export interface StorageAdapter {
  put(key: string, data: Buffer | Uint8Array): Promise<void>;
  getStream(key: string): Promise<Readable>;
  delete(key: string): Promise<void>;
  exists(key: string): Promise<boolean>;
}
