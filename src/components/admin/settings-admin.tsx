"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Save, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { getJson, patchJson } from "@/lib/api-client";
import { formatDateBn, formatNumberBn } from "@/lib/format";
import { messages } from "@/lib/messages";

interface SettingsView {
  general: {
    registrationOpen: boolean;
    googleLoginEnabled: boolean;
    googleCredentialsConfigured: boolean;
    updatedAt: string | null;
  };
  download: {
    questionPrice: number;
    dailyDownloadLimit: number;
    maxUploadMb: number;
    watermarkText: string;
    updatedAt: string | null;
  };
  email: {
    configured: boolean;
    updatedAt: string | null;
  };
}

function UpdatedText({ value }: { value: string | null }) {
  if (!value) return null;
  return (
    <p className="text-caption text-text-muted">
      {messages.adminSettings.lastUpdated}: {formatDateBn(new Date(value))}
    </p>
  );
}

export function SettingsAdmin() {
  const [view, setView] = useState<SettingsView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [general, setGeneral] = useState({ registrationOpen: true, googleLoginEnabled: false });
  const [savedGeneral, setSavedGeneral] = useState({
    registrationOpen: true,
    googleLoginEnabled: false,
  });
  const [generalBusy, setGeneralBusy] = useState(false);

  const [download, setDownload] = useState({
    questionPrice: "0",
    dailyDownloadLimit: "20",
    maxUploadMb: "10",
    watermarkText: "",
  });
  const [savedDownload, setSavedDownload] = useState({
    questionPrice: "0",
    dailyDownloadLimit: "20",
    maxUploadMb: "10",
    watermarkText: "",
  });
  const [downloadBusy, setDownloadBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await getJson<SettingsView>("/api/v1/admin/settings");
    setLoading(false);
    if (!result.ok || !result.data) {
      setError(result.error?.message ?? messages.errors.internal);
      return;
    }
    setView(result.data);
    const g = {
      registrationOpen: result.data.general.registrationOpen,
      googleLoginEnabled: result.data.general.googleLoginEnabled,
    };
    setGeneral(g);
    setSavedGeneral(g);
    const d = {
      questionPrice: String(result.data.download.questionPrice),
      dailyDownloadLimit: String(result.data.download.dailyDownloadLimit),
      maxUploadMb: String(result.data.download.maxUploadMb),
      watermarkText: result.data.download.watermarkText,
    };
    setDownload(d);
    setSavedDownload(d);
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (cancelled) return;
      await load();
    })();
    return () => {
      cancelled = true;
    };
  }, [load]);

  const generalDirty =
    general.registrationOpen !== savedGeneral.registrationOpen ||
    general.googleLoginEnabled !== savedGeneral.googleLoginEnabled;
  const downloadDirty =
    download.questionPrice !== savedDownload.questionPrice ||
    download.dailyDownloadLimit !== savedDownload.dailyDownloadLimit ||
    download.maxUploadMb !== savedDownload.maxUploadMb ||
    download.watermarkText !== savedDownload.watermarkText;

  const saveGeneral = async (): Promise<void> => {
    setGeneralBusy(true);
    const result = await patchJson("/api/v1/admin/settings/general", general);
    setGeneralBusy(false);
    if (!result.ok) {
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    toast.success(messages.adminSettings.saved);
    setSavedGeneral(general);
    void load();
  };

  const saveDownload = async (): Promise<void> => {
    setDownloadBusy(true);
    const result = await patchJson("/api/v1/admin/settings/download", {
      questionPrice: Number(download.questionPrice),
      dailyDownloadLimit: Number(download.dailyDownloadLimit),
      maxUploadMb: Number(download.maxUploadMb),
      watermarkText: download.watermarkText,
    });
    setDownloadBusy(false);
    if (!result.ok) {
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    toast.success(messages.adminSettings.saved);
    setSavedDownload(download);
    setConfirmOpen(false);
    void load();
  };

  if (loading) {
    return <SettingsSkeleton />;
  }

  if (error || !view) {
    return (
      <p role="alert" className="text-small text-danger">
        {error ?? messages.errors.internal}
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>{messages.adminSettings.generalTitle}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-small font-medium text-text">
                {messages.adminSettings.registrationOpen}
              </p>
              <p className="text-caption text-text-muted">
                {messages.adminSettings.registrationOpenHint}
              </p>
            </div>
            <Switch
              checked={general.registrationOpen}
              onCheckedChange={(checked) =>
                setGeneral((prev) => ({ ...prev, registrationOpen: checked }))
              }
              aria-label={messages.adminSettings.registrationOpen}
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-small font-medium text-text">
                {messages.adminSettings.googleLogin}
              </p>
              <p className="text-caption text-text-muted">
                {messages.adminSettings.googleLoginHint}
              </p>
              {!view.general.googleCredentialsConfigured ? (
                <p className="mt-1 text-caption text-warning">
                  {messages.adminSettings.googleNotConfigured}
                </p>
              ) : null}
            </div>
            <Switch
              checked={general.googleLoginEnabled}
              onCheckedChange={(checked) =>
                setGeneral((prev) => ({ ...prev, googleLoginEnabled: checked }))
              }
              disabled={!view.general.googleCredentialsConfigured}
              aria-label={messages.adminSettings.googleLogin}
            />
          </div>
          <UpdatedText value={view.general.updatedAt} />
          {generalDirty ? (
            <Button
              type="button"
              onClick={() => void saveGeneral()}
              loading={generalBusy}
              className="self-start"
            >
              <Save aria-hidden="true" />
              {messages.adminSettings.save}
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{messages.adminSettings.downloadTitle}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1">
              <Label htmlFor="setting-price">{messages.adminSettings.questionPrice}</Label>
              <Input
                id="setting-price"
                type="number"
                min={0}
                step="0.01"
                lang="en"
                value={download.questionPrice}
                onChange={(e) =>
                  setDownload((prev) => ({ ...prev, questionPrice: e.target.value }))
                }
              />
              <p className="text-caption text-text-muted">
                {messages.adminSettings.questionPriceHint}
              </p>
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="setting-limit">{messages.adminSettings.dailyLimit}</Label>
              <Input
                id="setting-limit"
                type="number"
                min={0}
                lang="en"
                value={download.dailyDownloadLimit}
                onChange={(e) =>
                  setDownload((prev) => ({ ...prev, dailyDownloadLimit: e.target.value }))
                }
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="setting-upload">{messages.adminSettings.maxUploadMb}</Label>
              <Input
                id="setting-upload"
                type="number"
                min={1}
                lang="en"
                value={download.maxUploadMb}
                onChange={(e) => setDownload((prev) => ({ ...prev, maxUploadMb: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="setting-watermark">{messages.adminSettings.watermarkText}</Label>
              <Input
                id="setting-watermark"
                value={download.watermarkText}
                onChange={(e) =>
                  setDownload((prev) => ({ ...prev, watermarkText: e.target.value }))
                }
              />
            </div>
          </div>
          <UpdatedText value={view.download.updatedAt} />
          {downloadDirty ? (
            <Button type="button" onClick={() => setConfirmOpen(true)} className="self-start">
              <Save aria-hidden="true" />
              {messages.adminSettings.save}
            </Button>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{messages.adminSettings.emailTitle}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <p className="inline-flex items-center gap-2 text-small text-text">
            {view.email.configured ? (
              <>
                <Check aria-hidden="true" className="size-4 text-success" />
                {messages.adminSettings.emailConfigured}
              </>
            ) : (
              <>
                <X aria-hidden="true" className="size-4 text-danger" />
                {messages.adminSettings.emailNotConfigured}
              </>
            )}
          </p>
          <p className="text-caption text-text-muted">{messages.adminSettings.emailHint}</p>
        </CardContent>
      </Card>

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{messages.adminSettings.confirmTitle}</DialogTitle>
            <DialogDescription>{messages.adminSettings.confirmBody}</DialogDescription>
          </DialogHeader>
          <dl className="flex flex-col gap-2 text-small">
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">{messages.adminSettings.questionPrice}</dt>
              <dd className="tabular-nums">
                {formatNumberBn(Number(savedDownload.questionPrice))} →{" "}
                {formatNumberBn(Number(download.questionPrice))}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">{messages.adminSettings.dailyLimit}</dt>
              <dd className="tabular-nums">
                {formatNumberBn(Number(savedDownload.dailyDownloadLimit))} →{" "}
                {formatNumberBn(Number(download.dailyDownloadLimit))}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">{messages.adminSettings.maxUploadMb}</dt>
              <dd className="tabular-nums">
                {formatNumberBn(Number(savedDownload.maxUploadMb))} →{" "}
                {formatNumberBn(Number(download.maxUploadMb))}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-text-muted">{messages.adminSettings.watermarkText}</dt>
              <dd>
                {savedDownload.watermarkText || "—"} → {download.watermarkText || "—"}
              </dd>
            </div>
          </dl>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setConfirmOpen(false)}
              disabled={downloadBusy}
            >
              <X aria-hidden="true" />
              {messages.adminSettings.cancel}
            </Button>
            <Button type="button" onClick={() => void saveDownload()} loading={downloadBusy}>
              <Save aria-hidden="true" />
              {messages.adminSettings.confirmSave}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function SettingsSkeleton() {
  return (
    <div className="flex flex-col gap-4" aria-hidden="true">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-40 animate-pulse rounded-card bg-surface-2" />
      ))}
    </div>
  );
}
