"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { DownloadButton } from "@/components/public/download-button";
import { EmptyState } from "@/components/shared/empty-state";
import { Meter } from "@/components/shared/meter";
import { Pagination } from "@/components/shared/pagination";
import { getJson, patchJson, postJson } from "@/lib/api-client";
import { formatDateBn, formatNumberBn } from "@/lib/format";
import { messages } from "@/lib/messages";
import { profileUpdateSchema, type ProfileUpdateOutput } from "@/lib/validators/account";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { Field } from "@/components/auth/field";
import { PasswordInput } from "@/components/auth/password-input";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTheme } from "next-themes";
import { AlertCircle, CheckCircle2, Download, MailWarning } from "lucide-react";

export type AccountTab = "profile" | "history" | "security" | "preferences";

const TABS: { value: AccountTab; label: string }[] = [
  { value: "profile", label: messages.accountTabs.profile },
  { value: "history", label: messages.accountTabs.history },
  { value: "security", label: messages.accountTabs.security },
  { value: "preferences", label: messages.accountTabs.preferences },
];

interface ProfileData {
  name: string;
  email: string;
  phone: string | null;
  emailVerifiedAt: string | null;
  departmentId: string | null;
  academicYear: number | null;
  collegeName: string | null;
  role: string;
}

interface DepartmentOption {
  id: string;
  nameBn: string;
  slug: string;
}

interface SessionRow {
  id: string;
  isCurrent: boolean;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  userAgent: string | null;
}

interface HistoryItem {
  id: string;
  createdAt: string;
  format: string;
  questionSlug: string;
  courseCode: string;
  courseNameBn: string | null;
  courseNameEn: string | null;
  examYear: number;
}

interface HistoryResult {
  items: HistoryItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  todayCount: number;
  dailyLimit: number | null;
}

const YEAR_OPTIONS = [
  { value: "1", label: messages.accountTabs.year1 },
  { value: "2", label: messages.accountTabs.year2 },
  { value: "3", label: messages.accountTabs.year3 },
  { value: "4", label: messages.accountTabs.year4 },
] as const;

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0))
    .join("")
    .toUpperCase();
}

export function AccountTabs({ profile }: { profile: ProfileData }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const activeTab: AccountTab =
    tabParam === "history" || tabParam === "security" || tabParam === "preferences"
      ? tabParam
      : "profile";

  const [resendBusy, setResendBusy] = useState(false);
  const [departments, setDepartments] = useState<DepartmentOption[]>([]);
  const [sessions, setSessions] = useState<SessionRow[]>([]);
  const [history, setHistory] = useState<HistoryResult | null>(null);
  const [historyPage, setHistoryPage] = useState(1);
  const [confirmLogoutAll, setConfirmLogoutAll] = useState(false);
  const [twoFactorStatus, setTwoFactorStatus] = useState<{
    enrolled: boolean;
    enabledAt: string | null;
    required: boolean;
  } | null>(null);
  const [confirmRegen, setConfirmRegen] = useState(false);
  const [regenBusy, setRegenBusy] = useState(false);
  const [newRecoveryCodes, setNewRecoveryCodes] = useState<string[] | null>(null);
  const [logoutAllBusy, setLogoutAllBusy] = useState(false);
  const [revokeBusyId, setRevokeBusyId] = useState<string | null>(null);
  const { theme, setTheme } = useTheme();

  const {
    register,
    handleSubmit,
    reset,
    control,
    getValues,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({
    resolver: zodResolver(profileUpdateSchema),
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: {
      name: profile.name,
      phone: profile.phone ?? "",
      departmentId: profile.departmentId ?? "",
      academicYear: profile.academicYear ?? undefined,
      collegeName: profile.collegeName ?? "",
    },
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPasswordForm,
    control: passwordControl,
    setFocus: setPasswordFocus,
    formState: { errors: passwordErrors, isSubmitting: passwordSubmitting },
  } = useForm<{
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }>({
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" },
  });

  const newPasswordValue = useWatch({ control: passwordControl, name: "newPassword" }) ?? "";
  const confirmPasswordValue =
    useWatch({ control: passwordControl, name: "confirmPassword" }) ?? "";
  const passwordsMismatch = Boolean(
    newPasswordValue && confirmPasswordValue && newPasswordValue !== confirmPasswordValue,
  );

  const loadDepartments = useCallback(async () => {
    const result = await getJson<DepartmentOption[]>("/api/v1/account/departments");
    if (result.ok && result.data) {
      setDepartments(result.data);
    }
  }, []);

  const loadSessions = useCallback(async () => {
    const result = await getJson<SessionRow[]>("/api/v1/account/sessions");
    if (result.ok && result.data) {
      setSessions(result.data);
    }
  }, []);

  const loadHistory = useCallback(async (page: number) => {
    const result = await getJson<HistoryResult>(`/api/v1/account/downloads?page=${page}`);
    if (result.ok && result.data) {
      setHistory(result.data);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (cancelled) return;
      await loadDepartments();
    })();
    return () => {
      cancelled = true;
    };
  }, [loadDepartments]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (cancelled) return;
      if (activeTab === "security") {
        await loadSessions();
        if (profile.role === "super_admin") {
          const statusResult = await getJson<{
            enrolled: boolean;
            enabledAt: string | null;
            required: boolean;
          }>("/api/v1/auth/2fa/status");
          if (statusResult.ok && statusResult.data) {
            setTwoFactorStatus(statusResult.data);
          }
        }
      }
      if (activeTab === "history") {
        await loadHistory(historyPage);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeTab, historyPage, loadHistory, loadSessions, profile.role]);

  const onTabChange = (value: string): void => {
    const params = new URLSearchParams(searchParams.toString());
    if (value === "profile") {
      params.delete("tab");
    } else {
      params.set("tab", value);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  const onResend = async (): Promise<void> => {
    setResendBusy(true);
    const result = await postJson("/api/v1/auth/resend-verification", { email: profile.email });
    setResendBusy(false);
    if (result.ok) {
      toast.success(messages.accountTabs.resendSent);
    } else {
      toast.error(result.error?.message ?? messages.errors.internal);
    }
  };

  const onSaveProfile = async (values: ProfileUpdateOutput): Promise<void> => {
    const payload = {
      name: values.name,
      phone: values.phone?.trim() ? values.phone : null,
      departmentId: values.departmentId ? values.departmentId : null,
      academicYear: values.academicYear ?? null,
      collegeName: values.collegeName?.trim() ? values.collegeName : null,
    };
    const result = await patchJson<ProfileData>("/api/v1/account/profile", payload);
    if (!result.ok) {
      toast.error(result.error?.message ?? messages.errors.internal);
      return;
    }
    if (result.data) {
      reset({
        name: result.data.name,
        phone: result.data.phone ?? "",
        departmentId: result.data.departmentId ?? "",
        academicYear: result.data.academicYear ?? undefined,
        collegeName: result.data.collegeName ?? "",
      });
    }
    toast.success(messages.accountTabs.profileSaved);
    router.refresh();
  };

  const onChangePassword = async (values: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<void> => {
    if (values.newPassword !== values.confirmPassword) {
      setPasswordFocus("confirmPassword");
      return;
    }
    const result = await postJson("/api/v1/account/change-password", {
      currentPassword: values.currentPassword,
      newPassword: values.newPassword,
    });
    if (!result.ok) {
      toast.error(result.error?.message ?? messages.errors.internal);
      return;
    }
    resetPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
    toast.success(messages.accountTabs.passwordChanged);
  };

  const onRevokeSession = async (sessionId: string): Promise<void> => {
    setRevokeBusyId(sessionId);
    const response = await fetch(`/api/v1/account/sessions/${sessionId}`, { method: "DELETE" });
    setRevokeBusyId(null);
    if (!response.ok) {
      toast.error(messages.errors.internal);
      return;
    }
    toast.success(messages.accountTabs.sessionRevoked);
    await loadSessions();
  };

  const onRegenerateRecovery = async (): Promise<void> => {
    setRegenBusy(true);
    const result = await postJson<{ recoveryCodes: string[] }>(
      "/api/v1/auth/2fa/recovery-codes",
      {},
    );
    setRegenBusy(false);
    if (!result.ok || !result.data) {
      toast.error(result.error?.message ?? messages.errors.internal);
      return;
    }
    setNewRecoveryCodes(result.data.recoveryCodes);
    setConfirmRegen(false);
    toast.success(messages.accountTabs.regenerateRecoveryDone);
  };

  const onLogoutAll = async (): Promise<void> => {
    setLogoutAllBusy(true);
    const result = await postJson("/api/v1/account/logout-all", {});
    setLogoutAllBusy(false);
    if (!result.ok) {
      toast.error(result.error?.message ?? messages.errors.internal);
      return;
    }
    router.push("/login");
    router.refresh();
  };

  const isVerified = Boolean(profile.emailVerifiedAt);
  const departmentValue = useWatch({ control, name: "departmentId" }) ?? "";
  const yearValue = useWatch({ control, name: "academicYear" });

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-center gap-4">
        <span
          aria-hidden="true"
          className="flex size-14 shrink-0 items-center justify-center rounded-full bg-primary-soft text-h3 font-bold text-primary"
        >
          {initials(profile.name)}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-h1 font-bold text-text">{profile.name}</h1>
          <p className="flex flex-wrap items-center gap-2 text-small text-text-muted">
            <span lang="en" className="font-latin">
              {profile.email}
            </span>
            {isVerified ? (
              <Badge variant="success">
                <CheckCircle2 aria-hidden="true" />
                {messages.account.verified}
              </Badge>
            ) : (
              <Badge variant="warning">
                <AlertCircle aria-hidden="true" />
                {messages.account.unverified}
              </Badge>
            )}
          </p>
        </div>
      </header>

      {!isVerified ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-warning/30 bg-warning-soft px-4 py-3"
        >
          <span className="inline-flex items-center gap-2 text-small text-warning">
            <MailWarning aria-hidden="true" className="size-4 shrink-0" />
            {messages.accountTabs.unverifiedBanner}
          </span>
          <Button
            type="button"
            size="sm"
            variant="secondary"
            disabled={resendBusy}
            onClick={() => void onResend()}
          >
            {resendBusy ? messages.form.loading : messages.accountTabs.resend}
          </Button>
        </div>
      ) : null}

      <Tabs
        value={activeTab}
        onValueChange={onTabChange}
        orientation="vertical"
        className="flex flex-col gap-4 lg:flex-row lg:gap-6"
      >
        <TabsList
          aria-label={messages.account.title}
          className="flex w-full gap-1 overflow-x-auto rounded-card bg-surface-2 p-1 lg:w-56 lg:shrink-0 lg:flex-col lg:items-stretch lg:overflow-visible"
        >
          {TABS.map((tab) => (
            <TabsTrigger
              key={tab.value}
              value={tab.value}
              className="min-h-11 shrink-0 justify-center lg:justify-start"
            >
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        <div className="min-w-0 flex-1">
          <TabsContent value="profile">
            <div className="rounded-card border border-border bg-bg">
              <div className="px-5 py-5">
                <form
                  onSubmit={handleSubmit(onSaveProfile)}
                  className="flex flex-col gap-4"
                  noValidate
                >
                  <Field
                    id="profile-name"
                    label={messages.form.name}
                    error={errors.name ? messages.validation.name : undefined}
                  >
                    <Input
                      id="profile-name"
                      autoComplete="name"
                      aria-invalid={Boolean(errors.name)}
                      aria-describedby="profile-name-error"
                      {...register("name")}
                    />
                  </Field>
                  <div className="flex flex-col gap-1">
                    <Field
                      id="profile-phone"
                      label={messages.form.phone}
                      error={errors.phone ? messages.validation.phone : undefined}
                    >
                      <Input
                        id="profile-phone"
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby="profile-phone-error"
                        {...register("phone")}
                      />
                    </Field>
                    <p className="flex items-center gap-2 text-caption text-text-muted">
                      <Badge variant="neutral">{messages.account.phoneUnverified}</Badge>
                    </p>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="profile-department" className="text-sm font-medium text-text">
                      {messages.accountTabs.department}
                    </label>
                    <Select
                      value={departmentValue || undefined}
                      onValueChange={(value) => {
                        reset(
                          {
                            name: getValues("name"),
                            phone: getValues("phone"),
                            departmentId: value,
                            academicYear: getValues("academicYear"),
                            collegeName: getValues("collegeName"),
                          },
                          { keepDirty: true },
                        );
                      }}
                    >
                      <SelectTrigger id="profile-department" className="w-full">
                        <SelectValue placeholder={messages.accountTabs.noDepartment} />
                      </SelectTrigger>
                      <SelectContent>
                        {departments.map((department) => (
                          <SelectItem key={department.id} value={department.id}>
                            {department.nameBn}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex flex-col gap-1">
                    <label htmlFor="profile-year" className="text-sm font-medium text-text">
                      {messages.accountTabs.academicYear}
                    </label>
                    <Select
                      value={yearValue ? String(yearValue) : undefined}
                      onValueChange={(value) => {
                        reset(
                          {
                            name: getValues("name"),
                            phone: getValues("phone"),
                            departmentId: getValues("departmentId"),
                            academicYear: Number(value),
                            collegeName: getValues("collegeName"),
                          },
                          { keepDirty: true },
                        );
                      }}
                    >
                      <SelectTrigger id="profile-year" className="w-full">
                        <SelectValue placeholder={messages.accountTabs.noYear} />
                      </SelectTrigger>
                      <SelectContent>
                        {YEAR_OPTIONS.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Field id="profile-college" label={messages.accountTabs.college}>
                    <Input
                      id="profile-college"
                      autoComplete="organization"
                      {...register("collegeName")}
                    />
                  </Field>
                  <Button
                    type="submit"
                    disabled={!isDirty || isSubmitting}
                    className="min-h-12 w-full sm:w-auto"
                  >
                    {isSubmitting ? messages.accountTabs.saving : messages.accountTabs.save}
                  </Button>
                </form>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="history">
            <div className="rounded-card border border-border bg-bg">
              <div className="flex flex-col gap-4 px-5 py-5">
                {history ? (
                  <Meter todayCount={history.todayCount} dailyLimit={history.dailyLimit} />
                ) : null}
                {!history || history.items.length === 0 ? (
                  <EmptyState
                    icon={<Download aria-hidden="true" />}
                    title={messages.accountTabs.historyEmptyTitle}
                    description={messages.accountTabs.historyEmptyHint}
                  />
                ) : (
                  <>
                    <ul className="flex flex-col divide-y divide-border">
                      {history.items.map((item) => (
                        <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                          <div className="min-w-0">
                            <Link
                              href={`/question/${item.questionSlug}`}
                              className="block truncate text-body font-medium text-text hover:text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                            >
                              {item.courseNameBn ?? item.courseNameEn ?? item.courseCode}
                            </Link>
                            <p className="text-small text-text-muted">
                              <span lang="en" className="font-latin tabular-nums">
                                {item.courseCode}
                              </span>{" "}
                              · {formatNumberBn(item.examYear)} ·{" "}
                              <span lang="en">{item.format.toUpperCase()}</span>
                            </p>
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1">
                            <time dateTime={item.createdAt} className="text-small text-text-muted">
                              {formatDateBn(new Date(item.createdAt))}
                            </time>
                            <DownloadButton
                              slug={item.questionSlug}
                              format={
                                item.format === "docx" || item.format === "md" ? item.format : "pdf"
                              }
                              state={profile.emailVerifiedAt ? "ready" : "unverified"}
                              className="min-h-11 px-3 text-small"
                            />
                          </div>
                        </li>
                      ))}
                    </ul>
                    <Pagination
                      page={history.page}
                      totalPages={history.totalPages}
                      buildHref={(nextPage) => {
                        setHistoryPage(nextPage);
                        return `/account?tab=history&page=${nextPage}`;
                      }}
                    />
                  </>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="security">
            <div className="flex flex-col gap-6">
              <div className="rounded-card border border-border bg-bg">
                <div className="px-5 py-5">
                  <h2 className="text-h3 font-semibold text-text">
                    {messages.accountTabs.changePasswordTitle}
                  </h2>
                  <form
                    onSubmit={handlePasswordSubmit(onChangePassword)}
                    className="mt-4 flex flex-col gap-4"
                    noValidate
                  >
                    <Field
                      id="current-password"
                      label={messages.accountTabs.currentPassword}
                      error={
                        passwordErrors.currentPassword ? messages.validation.password : undefined
                      }
                    >
                      <PasswordInput
                        id="current-password"
                        autoComplete="current-password"
                        capsLockHintId="current-password-caps-lock"
                        aria-invalid={Boolean(passwordErrors.currentPassword)}
                        aria-describedby="current-password-error current-password-caps-lock"
                        {...registerPassword("currentPassword")}
                      />
                    </Field>
                    <Field
                      id="new-password"
                      label={messages.accountTabs.newPassword}
                      error={passwordErrors.newPassword ? messages.validation.password : undefined}
                    >
                      <PasswordInput
                        id="new-password"
                        autoComplete="new-password"
                        capsLockHintId="new-password-caps-lock"
                        aria-invalid={Boolean(passwordErrors.newPassword)}
                        aria-describedby="new-password-error new-password-caps-lock"
                        {...registerPassword("newPassword")}
                      />
                    </Field>
                    <Field
                      id="confirm-password"
                      label={messages.accountTabs.confirmPassword}
                      error={passwordsMismatch ? messages.accountTabs.passwordsMismatch : undefined}
                    >
                      <PasswordInput
                        id="confirm-password"
                        autoComplete="new-password"
                        capsLockHintId="confirm-password-caps-lock"
                        aria-invalid={passwordsMismatch}
                        aria-describedby="confirm-password-error confirm-password-caps-lock"
                        {...registerPassword("confirmPassword")}
                      />
                    </Field>
                    <Button
                      type="submit"
                      disabled={passwordSubmitting}
                      className="min-h-12 w-full sm:w-auto"
                    >
                      {passwordSubmitting
                        ? messages.form.loading
                        : messages.accountTabs.changePasswordTitle}
                    </Button>
                  </form>
                </div>
              </div>

              <div className="rounded-card border border-border bg-bg">
                <div className="flex flex-col gap-4 px-5 py-5">
                  <h2 className="text-h3 font-semibold text-text">
                    {messages.accountTabs.sessionsTitle}
                  </h2>
                  {sessions.length === 0 ? (
                    <p className="text-small text-text-muted">{messages.errors.internal}</p>
                  ) : (
                    <ul className="flex flex-col divide-y divide-border">
                      {sessions.map((session) => (
                        <li
                          key={session.id}
                          className="flex items-center justify-between gap-3 py-3"
                        >
                          <div className="min-w-0">
                            <p className="flex flex-wrap items-center gap-2 text-body font-medium text-text">
                              {session.isCurrent
                                ? messages.accountTabs.thisDevice
                                : messages.accountTabs.lastSeen}
                              {session.isCurrent ? (
                                <Badge variant="primary">{messages.accountTabs.thisDevice}</Badge>
                              ) : null}
                            </p>
                            <p className="truncate text-small text-text-muted">
                              {formatDateBn(new Date(session.lastSeenAt))}
                              {session.userAgent ? ` · ${session.userAgent}` : ""}
                            </p>
                          </div>
                          {!session.isCurrent ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              disabled={revokeBusyId === session.id}
                              onClick={() => void onRevokeSession(session.id)}
                            >
                              {messages.accountTabs.revoke}
                            </Button>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                  <div className="flex flex-col gap-3 border-t border-border pt-4">
                    {confirmLogoutAll ? (
                      <>
                        <p className="text-small text-text-muted">
                          {messages.accountTabs.logoutAllConfirm}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="destructive"
                            disabled={logoutAllBusy}
                            onClick={() => void onLogoutAll()}
                          >
                            {messages.accountTabs.confirm}
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            onClick={() => setConfirmLogoutAll(false)}
                          >
                            {messages.accountTabs.cancel}
                          </Button>
                        </div>
                      </>
                    ) : (
                      <Button
                        type="button"
                        variant="destructive"
                        className="w-full sm:w-auto"
                        onClick={() => setConfirmLogoutAll(true)}
                      >
                        {messages.accountTabs.logoutAll}
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              {profile.role === "super_admin" ? (
                <div className="rounded-card border border-border bg-bg">
                  <div className="flex flex-col gap-3 px-5 py-5">
                    <h2 className="text-h3 font-semibold text-text">
                      {messages.accountTabs.twoFactorTitle}
                    </h2>
                    <p className="flex flex-wrap items-center gap-2 text-small text-text-muted">
                      <span>
                        {messages.adminSettings.twoFactorTitle}:{" "}
                        {twoFactorStatus?.enrolled
                          ? messages.accountTabs.twoFactorOn
                          : messages.accountTabs.twoFactorOff}
                      </span>
                      {twoFactorStatus?.required ? (
                        <Badge variant="warning">
                          {messages.adminSettings.twoFactorRequiredOn}
                        </Badge>
                      ) : null}
                    </p>
                    {twoFactorStatus?.enrolled ? (
                      confirmRegen ? (
                        <>
                          <p className="text-small text-text-muted">
                            {messages.accountTabs.regenerateRecoveryConfirmTitle}.{" "}
                            {messages.accountTabs.regenerateRecoveryConfirmBody}
                          </p>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="destructive"
                              disabled={regenBusy}
                              onClick={() => void onRegenerateRecovery()}
                            >
                              {regenBusy ? messages.form.loading : messages.accountTabs.confirm}
                            </Button>
                            <Button
                              type="button"
                              variant="secondary"
                              onClick={() => setConfirmRegen(false)}
                            >
                              {messages.accountTabs.cancel}
                            </Button>
                          </div>
                        </>
                      ) : (
                        <Button
                          type="button"
                          variant="secondary"
                          className="w-full sm:w-auto"
                          onClick={() => setConfirmRegen(true)}
                        >
                          {messages.accountTabs.regenerateRecovery}
                        </Button>
                      )
                    ) : null}
                    {newRecoveryCodes ? (
                      <div className="flex flex-col gap-2 rounded-card border border-border bg-surface px-4 py-3">
                        <p className="text-small font-medium text-text">
                          {messages.accountTabs.recoveryCodesTitle}
                        </p>
                        <ul className="grid grid-cols-2 gap-1 sm:grid-cols-3">
                          {newRecoveryCodes.map((code) => (
                            <li
                              key={code}
                              lang="en"
                              className="font-latin text-small tabular-nums text-text"
                            >
                              {code}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </div>
          </TabsContent>

          <TabsContent value="preferences">
            <div className="rounded-card border border-border bg-bg">
              <div className="flex flex-col gap-4 px-5 py-5">
                <h2 className="text-h3 font-semibold text-text">
                  {messages.accountTabs.themeTitle}
                </h2>
                <div
                  className="flex flex-wrap gap-2"
                  role="radiogroup"
                  aria-label={messages.accountTabs.themeTitle}
                >
                  {(
                    [
                      { value: "light", label: messages.accountTabs.themeLight },
                      { value: "dark", label: messages.accountTabs.themeDark },
                      { value: "system", label: messages.accountTabs.themeSystem },
                    ] as const
                  ).map((option) => {
                    const isActive = theme === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={isActive}
                        onClick={() => {
                          setTheme(option.value);
                          toast.success(messages.accountTabs.themeSaved);
                        }}
                        className={
                          isActive
                            ? "inline-flex min-h-11 items-center rounded-full border border-primary bg-primary-soft px-4 text-small font-medium text-primary focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                            : "inline-flex min-h-11 items-center rounded-full border border-border bg-bg px-4 text-small font-medium text-text transition-colors hover:bg-surface focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-bg"
                        }
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  );
}
