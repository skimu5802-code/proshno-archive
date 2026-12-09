import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

const BASE32_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const STEP_MS = 30_000;
const CODE_DIGITS = 6;

function base32Encode(buffer: Buffer): string {
  let bits = 0;
  let value = 0;
  let output = "";
  for (const byte of buffer) {
    value = (value << 8) | byte;
    bits += 8;
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return output;
}

function base32Decode(input: string): Buffer {
  const normalized = input.toUpperCase().replace(/=+$/, "");
  let bits = 0;
  let value = 0;
  const bytes: number[] = [];
  for (const character of normalized) {
    const index = BASE32_ALPHABET.indexOf(character);
    if (index < 0) {
      throw new Error("Invalid base32 secret");
    }
    value = (value << 5) | index;
    bits += 5;
    if (bits >= 8) {
      bytes.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Buffer.from(bytes);
}

export function generateTotpSecret(): string {
  return base32Encode(randomBytes(20));
}

/** RFC 6238 TOTP at a given instant, truncated to six digits. */
export function generateTotpCode(secret: string, epochMs: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(Math.floor(epochMs / STEP_MS)));
  const digest = createHmac("sha1", base32Decode(secret)).update(counter).digest();
  const offsetByte = digest.subarray(19, 20)[0];
  if (offsetByte === undefined) {
    throw new Error("Invalid TOTP digest");
  }
  const offset = offsetByte & 0x0f;
  const value = digest.readUInt32BE(offset) & 0x7fffffff;
  return (value % 10 ** CODE_DIGITS).toString().padStart(CODE_DIGITS, "0");
}

/** Accepts the current 30-second step and its immediate neighbours. */
export function verifyTotpCode(secret: string, code: string, now: number = Date.now()): boolean {
  if (!new RegExp(`^\\d{${CODE_DIGITS}}$`).test(code)) {
    return false;
  }
  const candidate = Buffer.from(code);
  let matched = false;
  for (const stepOffset of [-1, 0, 1]) {
    const expected = Buffer.from(generateTotpCode(secret, now + stepOffset * STEP_MS));
    if (timingSafeEqual(expected, candidate)) {
      matched = true;
    }
  }
  return matched;
}

export function buildTotpUri(secret: string, email: string, issuer: string): string {
  const label = encodeURIComponent(`${issuer}:${email}`);
  const parameters = new URLSearchParams({
    secret,
    issuer,
    algorithm: "SHA1",
    digits: String(CODE_DIGITS),
    period: String(STEP_MS / 1000),
  });
  return `otpauth://totp/${label}?${parameters.toString()}`;
}
