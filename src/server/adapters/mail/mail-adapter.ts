export interface ContactMessageInput {
  to: string;
  fromName: string;
  fromEmail: string;
  message: string;
  questionLink?: string;
}

export interface MailAdapter {
  sendVerificationEmail(input: { to: string; url: string }): Promise<void>;
  sendPasswordResetEmail(input: { to: string; url: string }): Promise<void>;
  sendContactMessage(input: ContactMessageInput): Promise<void>;
}
