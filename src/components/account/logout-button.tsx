"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/api-client";
import { messages } from "@/lib/messages";

export function LogoutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const onClick = async (): Promise<void> => {
    setBusy(true);
    await postJson("/api/v1/auth/logout", {});
    router.push("/");
    router.refresh();
  };

  return (
    <Button type="button" variant="secondary" disabled={busy} onClick={() => void onClick()}>
      {busy ? messages.form.loading : messages.account.logout}
    </Button>
  );
}
