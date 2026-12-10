"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getJson, postJson } from "@/lib/api-client";
import { messages } from "@/lib/messages";

interface TwoFactorStatus {
  enrolled: boolean;
  enabledAt: string | null;
  required: boolean;
}

interface SetupResult {
  secret: string;
  uri: string;
  qrDataUrl: string;
  recoveryCodes: string[];
}

export function TwoFactorSetup({ initial }: { initial: TwoFactorStatus }) {
  const [status, setStatus] = useState(initial);
  const [setup, setSetup] = useState<SetupResult | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const refreshStatus = async (): Promise<void> => {
    const result = await getJson<TwoFactorStatus>("/api/v1/auth/2fa/status");
    if (result.ok && result.data) {
      setStatus(result.data);
    }
  };

  const onSetup = async (): Promise<void> => {
    setBusy(true);
    setError(null);
    setDone(false);
    const result = await postJson<SetupResult>("/api/v1/auth/2fa/setup", {});
    setBusy(false);
    if (!result.ok || !result.data) {
      setError(result.error?.message ?? messages.errors.internal);
      return;
    }
    setSetup(result.data);
  };

  const onConfirm = async (): Promise<void> => {
    setBusy(true);
    setError(null);
    const result = await postJson("/api/v1/auth/2fa/confirm", { code });
    setBusy(false);
    if (!result.ok) {
      setError(result.error?.message ?? messages.errors.internal);
      return;
    }
    setSetup(null);
    setCode("");
    setDone(true);
    await refreshStatus();
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{messages.adminSettings.twoFactorTitle}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={status.enrolled ? "success" : "warning"}>
            {status.enrolled
              ? messages.adminSettings.twoFactorOn
              : messages.adminSettings.twoFactorOff}
          </Badge>
          <Badge variant={status.required ? "primary" : "neutral"}>
            {status.required
              ? messages.adminSettings.twoFactorRequiredOn
              : messages.adminSettings.twoFactorRequiredOff}
          </Badge>
        </div>
        <p className="text-small text-text-muted">{messages.adminSettings.twoFactorHint}</p>

        {done ? (
          <p role="status" className="text-small font-medium text-success">
            {messages.adminSettings.enabledMessage}
          </p>
        ) : null}
        {error ? (
          <p role="alert" className="text-small text-danger">
            {error}
          </p>
        ) : null}

        {!setup ? (
          <div>
            <Button type="button" onClick={() => void onSetup()} loading={busy}>
              {status.enrolled
                ? messages.adminSettings.resetupButton
                : messages.adminSettings.setupButton}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <p className="text-small text-text-muted">{messages.adminSettings.scanHint}</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- data URL QR from server */}
            <img
              src={setup.qrDataUrl}
              alt={messages.adminSettings.scanHint}
              className="size-48 rounded-card border border-border bg-bg p-2"
            />
            <p className="text-small text-text">
              {messages.adminSettings.secretLabel}:{" "}
              <span lang="en" className="font-latin font-medium">
                {setup.secret}
              </span>
            </p>
            <div>
              <p className="text-small font-medium text-text">
                {messages.adminSettings.recoveryTitle}
              </p>
              <p className="text-caption text-text-muted">{messages.adminSettings.recoveryHint}</p>
              <ul className="mt-2 grid grid-cols-2 gap-1 sm:grid-cols-3">
                {setup.recoveryCodes.map((recoveryCode) => (
                  <li
                    key={recoveryCode}
                    lang="en"
                    className="rounded-control bg-surface-2 px-2 py-1 text-center font-latin text-small"
                  >
                    {recoveryCode}
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex flex-col gap-1">
                <Label htmlFor="totp-code">{messages.adminSettings.codeLabel}</Label>
                <Input
                  id="totp-code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  className="sm:w-48"
                />
              </div>
              <Button type="button" onClick={() => void onConfirm()} loading={busy}>
                {messages.adminSettings.confirmButton}
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
