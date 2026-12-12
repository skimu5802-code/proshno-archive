import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SettingsAdmin, SettingsSkeleton } from "@/components/admin/settings-admin";
import { TwoFactorSetup } from "@/components/admin/two-factor-setup";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { messages } from "@/lib/messages";
import { markRequestTime } from "@/lib/request-time";
import { ForbiddenError, UnauthorizedError } from "@/server/errors/app-error";
import { getEnv } from "@/server/env";
import { requireAdminAreaSession } from "@/server/services/auth-service";
import { getTwoFactorStatus } from "@/server/services/two-factor-service";

export const metadata = { robots: { index: false, follow: false } };

export default async function AdminSettingsPage() {
  markRequestTime();
  const token = (await cookies()).get("session")?.value;

  let session;
  try {
    session = await requireAdminAreaSession(token);
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      redirect("/login?next=/admin/settings");
    }
    throw error;
  }

  if (session.user.role !== "super_admin") {
    throw new ForbiddenError(messages.errors.forbidden);
  }

  const status = await getTwoFactorStatus(token);
  const keyConfigured = Boolean(getEnv().TOTP_ENCRYPTION_KEY);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="text-h2 font-bold text-text">{messages.adminSettings.title}</h2>
      </div>

      <Suspense fallback={<SettingsSkeleton />}>
        <SettingsAdmin />
      </Suspense>

      <Card>
        <CardHeader>
          <CardTitle>{messages.adminSettings.securityTitle}</CardTitle>
        </CardHeader>
        <CardContent>
          {keyConfigured ? (
            <TwoFactorSetup
              initial={{
                enrolled: status.enrolled,
                enabledAt: status.enabledAt ? status.enabledAt.toISOString() : null,
                required: status.required,
              }}
            />
          ) : (
            <p role="alert" className="text-small text-danger">
              {messages.adminSettings.keyMissing}
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
