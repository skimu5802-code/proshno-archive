import type { ContactMessageInput, MailAdapter } from "@/server/adapters/mail/mail-adapter";

export interface DevMailMessage {
  to: string;
  kind: "email_verify" | "password_reset" | "contact";
  url?: string;
  fromName?: string;
  fromEmail?: string;
  message?: string;
  questionLink?: string;
  sentAt: string;
}

const MAX_MESSAGES = 50;
const outbox: DevMailMessage[] = [];

function record(message: DevMailMessage): void {
  outbox.push(message);
  if (outbox.length > MAX_MESSAGES) {
    outbox.shift();
  }
}

/** Dev/test only: read sent links. Never exposed in production. */
export function getDevMailMessages(to?: string): readonly DevMailMessage[] {
  return outbox.filter((message) => to === undefined || message.to === to).slice();
}

/** Local/test adapter: no external delivery and nothing in logs. */
export class DevMailAdapter implements MailAdapter {
  async sendVerificationEmail({ to, url }: { to: string; url: string }): Promise<void> {
    record({ to, kind: "email_verify", url, sentAt: new Date().toISOString() });
  }

  async sendPasswordResetEmail({ to, url }: { to: string; url: string }): Promise<void> {
    record({ to, kind: "password_reset", url, sentAt: new Date().toISOString() });
  }

  async sendContactMessage(input: ContactMessageInput): Promise<void> {
    record({
      to: input.to,
      kind: "contact",
      fromName: input.fromName,
      fromEmail: input.fromEmail,
      message: input.message,
      questionLink: input.questionLink,
      sentAt: new Date().toISOString(),
    });
  }
}
