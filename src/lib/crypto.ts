import { createHash, randomBytes } from "node:crypto";

const PUBLIC_ID_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/** SHA-256 hex of a token or IP; raw values are never stored. */
export function hashToken(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

/** Opaque, high-entropy token for sessions and one-time links. */
export function generateToken(): string {
  return randomBytes(32).toString("hex");
}

/** Non-sequential public identifier shown in watermarks. */
export function generatePublicId(): string {
  const bytes = randomBytes(10);
  return Array.from(bytes, (byte) => PUBLIC_ID_ALPHABET[byte % PUBLIC_ID_ALPHABET.length] ?? "A").join("");
}
