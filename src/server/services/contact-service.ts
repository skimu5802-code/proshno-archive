import { hashToken } from "@/lib/crypto";
import { messages } from "@/lib/messages";
import { DevMailAdapter } from "@/server/adapters/mail/dev-mail-adapter";
import type { MailAdapter } from "@/server/adapters/mail/mail-adapter";
import { ResendMailAdapter } from "@/server/adapters/mail/resend-mail-adapter";
import { getEnv } from "@/server/env";
import { ValidationError } from "@/server/errors/app-error";
import { enforceRateLimit } from "@/server/services/rate-limit-service";
import { contactSchema, type ContactOutput } from "@/server/validators/contact";

let cachedMailAdapter: MailAdapter | null = null;

function getMailAdapter(): MailAdapter {
  if (cachedMailAdapter) {
    return cachedMailAdapter;
  }
  const env = getEnv();
  const adapter: MailAdapter =
    env.NODE_ENV === "test" || !env.RESEND_API_KEY ? new DevMailAdapter() : new ResendMailAdapter();
  cachedMailAdapter = adapter;
  return adapter;
}

function parseContactInput(input: unknown): ContactOutput {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput, parsed.error.issues);
  }
  return parsed.data;
}

/** Sends a contact-form message to CONTACT_EMAIL (fallback: MAIL_FROM). Rate-limited per email + IP hash. */
export async function sendContactMessage(input: unknown, ip?: string): Promise<void> {
  const data = parseContactInput(input);
  const emailKey = data.email.toLowerCase();
  enforceRateLimit("contact", emailKey);
  if (ip) {
    enforceRateLimit("contact", `ip:${hashToken(ip)}`);
  }

  const env = getEnv();
  const to = env.CONTACT_EMAIL ?? env.MAIL_FROM;
  if (!to) {
    throw new ValidationError(messages.errors.internal);
  }

  await getMailAdapter().sendContactMessage({
    to,
    fromName: data.name,
    fromEmail: data.email,
    message: data.message,
    questionLink: data.questionLink,
  });
}
