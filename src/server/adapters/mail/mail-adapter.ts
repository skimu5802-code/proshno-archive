export interface MailAdapter {
  sendVerificationEmail(input: { to: string; url: string }): Promise<void>;
  sendPasswordResetEmail(input: { to: string; url: string }): Promise<void>;
}
