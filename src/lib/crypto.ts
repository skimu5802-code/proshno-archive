import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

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
  return Array.from(
    bytes,
    (byte) => PUBLIC_ID_ALPHABET[byte % PUBLIC_ID_ALPHABET.length] ?? "A",
  ).join("");
}

function encryptionKey(secret: string): Buffer {
  return createHash("sha256").update(secret).digest();
}

/** AES-256-GCM envelope: v1.<iv>.<tag>.<ciphertext>, all base64url encoded. */
export function encryptSecret(plaintext: string, secret: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(secret), iv);
  const encrypted = Buffer.concat([cipher.update(plaintext, "utf8"), cipher.final()]);
  return `v1.${iv.toString("base64url")}.${cipher.getAuthTag().toString("base64url")}.${encrypted.toString("base64url")}`;
}

export function decryptSecret(payload: string, secret: string): string {
  const parts = payload.split(".");
  if (parts.length !== 4 || parts[0] !== "v1") {
    throw new Error("Invalid encrypted secret envelope");
  }
  const iv = Buffer.from(parts[1] ?? "", "base64url");
  const tag = Buffer.from(parts[2] ?? "", "base64url");
  const ciphertext = Buffer.from(parts[3] ?? "", "base64url");
  const decipher = createDecipheriv("aes-256-gcm", encryptionKey(secret), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString("utf8");
}
