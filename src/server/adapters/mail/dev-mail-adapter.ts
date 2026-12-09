import type { MailAdapter } from "@/server/adapters/mail/mail-adapter";

/** Local/test adapter: no external delivery and no token in logs. */
export class DevMailAdapter implements MailAdapter {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async sendVerificationEmail(_input: { to: string; url: string }): Promise<void> {
    return;
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async sendPasswordResetEmail(_input: { to: string; url: string }): Promise<void> {
    return;
  }
}
