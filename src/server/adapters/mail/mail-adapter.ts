export interface MailAdapter {
  sendVerificationEmail(input: { to: string; url: string }): Promise<void>;
}
