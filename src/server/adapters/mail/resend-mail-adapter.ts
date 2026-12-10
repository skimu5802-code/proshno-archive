import { Resend } from "resend";
import { messages } from "@/lib/messages";
import type { ContactMessageInput, MailAdapter } from "@/server/adapters/mail/mail-adapter";
import { getEnv } from "@/server/env";

/** Production mail delivery. Configured only when RESEND_API_KEY is present. */
export class ResendMailAdapter implements MailAdapter {
  private readonly client: Resend;
  private readonly from: string;

  constructor() {
    const env = getEnv();
    if (!env.RESEND_API_KEY) {
      throw new Error("RESEND_API_KEY is required to create ResendMailAdapter");
    }
    this.client = new Resend(env.RESEND_API_KEY);
    this.from = env.MAIL_FROM ?? "proshnoarchive.com <onboarding@resend.dev>";
  }

  async sendVerificationEmail({ to, url }: { to: string; url: string }): Promise<void> {
    await this.client.emails.send({
      from: this.from,
      to,
      subject: messages.mail.verifySubject,
      html: `<p>${messages.mail.verifyIntro}</p><p><a href="${url}">${url}</a></p>`,
    });
  }

  async sendPasswordResetEmail({ to, url }: { to: string; url: string }): Promise<void> {
    await this.client.emails.send({
      from: this.from,
      to,
      subject: messages.mail.resetSubject,
      html: `<p>${messages.mail.resetIntro}</p><p><a href="${url}">${url}</a></p>`,
    });
  }

  async sendContactMessage(input: ContactMessageInput): Promise<void> {
    const escapeHtml = (value: string): string =>
      value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;");

    const questionLinkHtml = input.questionLink
      ? `<p>${escapeHtml(messages.contact.questionLinkLabel)}: <a href="${escapeHtml(input.questionLink)}">${escapeHtml(input.questionLink)}</a></p>`
      : "";

    await this.client.emails.send({
      from: this.from,
      to: input.to,
      replyTo: input.fromEmail,
      subject: messages.contact.mailSubject,
      html: `<p><strong>${escapeHtml(input.fromName)}</strong> (${escapeHtml(input.fromEmail)})</p><p>${escapeHtml(input.message).replaceAll("\n", "<br>")}</p>${questionLinkHtml}`,
    });
  }
}
