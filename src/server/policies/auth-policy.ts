interface AccountStatus {
  isActive: boolean;
  deletedAt: Date | null;
}

interface EmailStatus {
  emailVerifiedAt: Date | null;
}

export function isAccountActive(user: AccountStatus): boolean {
  return user.isActive && user.deletedAt === null;
}

export function hasVerifiedEmail(user: EmailStatus): boolean {
  return user.emailVerifiedAt !== null;
}
