import { hash } from "@node-rs/argon2";
import { messages } from "@/lib/messages";
import { ConflictError, ValidationError } from "@/server/errors/app-error";
import * as users from "@/server/repositories/user-repository";
import { uniquePublicId } from "@/server/services/auth-service";
import { adminCreateSchema, type AdminCreateInput } from "@/server/validators/admin";

/** Creates the one super admin. The password is hashed and never returned or logged. */
export async function createSuperAdmin(
  input: AdminCreateInput,
): Promise<{ userId: bigint; email: string }> {
  const parsed = adminCreateSchema.safeParse(input);
  if (!parsed.success) {
    throw new ValidationError(messages.errors.invalidInput);
  }
  if (await users.findActiveSuperAdmin()) {
    throw new ConflictError(messages.errors.superAdminExists);
  }

  const passwordHash = await hash(parsed.data.password);
  const user = await users.createSuperAdminUser({
    publicId: await uniquePublicId(),
    name: parsed.data.name,
    email: parsed.data.email,
    passwordHash,
    verifiedAt: new Date(),
  });
  if (!user) {
    throw new ConflictError(messages.errors.superAdminExists);
  }
  return { userId: user.id, email: user.email };
}
