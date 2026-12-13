"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  Ban,
  Check,
  ChevronDown,
  Eye,
  KeyRound,
  ShieldCheck,
  UserCog,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { EmptyState } from "@/components/shared/empty-state";
import { Pagination } from "@/components/shared/pagination";
import { ConfirmDialog } from "@/components/admin/confirm-dialog";
import { getJson, patchJson, postJson } from "@/lib/api-client";
import { formatDateBn, formatNumberBn } from "@/lib/format";
import { messages } from "@/lib/messages";

const PAGE_SIZE = 20;

interface UserRow {
  id: string;
  publicId: string;
  name: string;
  email: string;
  role: string;
  emailVerified: boolean;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  hasTwoFactor: boolean;
  downloadsToday: number;
  totalDownloads: number;
  uploadedCount: number;
}

interface UserListResult {
  rows: UserRow[];
  total: number;
  page: number;
  pageSize: number;
}

interface UserDetail extends UserRow {
  phone: string | null;
  emailVerifiedAt: string | null;
  departmentId: string | null;
  academicYear: number | null;
  collegeName: string | null;
  managerDepartmentIds: string[];
}

function roleLabel(role: string): string {
  if (role === "super_admin") return messages.adminRoles.super_admin;
  if (role === "content_manager") return messages.adminRoles.content_manager;
  return messages.adminRoles.student;
}

function roleVariant(role: string): "primary" | "warning" | "neutral" {
  if (role === "super_admin") return "primary";
  if (role === "content_manager") return "warning";
  return "neutral";
}

type ConfirmKind =
  | { kind: "block"; user: UserRow }
  | { kind: "unblock"; user: UserRow }
  | { kind: "role"; user: UserRow; role: "student" | "content_manager" }
  | { kind: "revoke"; user: UserRow };

export function UsersAdmin() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const search = searchParams.get("search") ?? "";
  const role = searchParams.get("role") ?? "";
  const verified = searchParams.get("verified") ?? "";
  const active = searchParams.get("active") ?? "";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") ?? "1", 10) || 1);

  const [rows, setRows] = useState<UserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState(search);
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmKind | null>(null);
  const [busy, setBusy] = useState(false);
  const [managerOpen, setManagerOpen] = useState(false);
  const [managerForm, setManagerForm] = useState({ name: "", email: "", password: "" });
  const [managerError, setManagerError] = useState<string | null>(null);
  const [managerBusy, setManagerBusy] = useState(false);

  const buildHref = useCallback(
    (nextPage: number) => {
      const params = new URLSearchParams(searchParams.toString());
      params.set("page", String(nextPage));
      return `${pathname}?${params.toString()}`;
    },
    [pathname, searchParams],
  );

  const updateParam = useCallback(
    (key: string, value: string) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      params.delete("page");
      router.push(`${pathname}?${params.toString()}`);
    },
    [pathname, router, searchParams],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (role) params.set("role", role);
    if (verified) params.set("verified", verified);
    if (active) params.set("active", active);
    params.set("page", String(page));
    params.set("pageSize", String(PAGE_SIZE));
    const result = await getJson<UserListResult>(`/api/v1/admin/users?${params.toString()}`);
    setLoading(false);
    if (!result.ok || !result.data) {
      setError(result.error?.message ?? messages.errors.internal);
      return;
    }
    setRows(result.data.rows);
    setTotal(result.data.total);
  }, [search, role, verified, active, page]);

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

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      if (cancelled) return;
      setSearchInput(search);
    })();
    return () => {
      cancelled = true;
    };
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== search) {
        updateParam("search", searchInput.trim());
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput, search, updateParam]);

  const openDetail = async (user: UserRow): Promise<void> => {
    setDetailLoading(true);
    const result = await getJson<UserDetail>(`/api/v1/admin/users/${user.id}`);
    setDetailLoading(false);
    if (!result.ok || !result.data) {
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    setDetail(result.data);
  };

  const runConfirm = async (): Promise<void> => {
    if (!confirm) return;
    setBusy(true);
    let result;
    if (confirm.kind === "block") {
      result = await patchJson(`/api/v1/admin/users/${confirm.user.id}/active`, {
        isActive: false,
      });
    } else if (confirm.kind === "unblock") {
      result = await patchJson(`/api/v1/admin/users/${confirm.user.id}/active`, { isActive: true });
    } else if (confirm.kind === "role") {
      result = await patchJson(`/api/v1/admin/users/${confirm.user.id}/role`, {
        role: confirm.role,
      });
    } else {
      result = await postJson(`/api/v1/admin/users/${confirm.user.id}/revoke-sessions`, {});
    }
    setBusy(false);
    if (!result.ok) {
      toast.error(result.error?.message ?? messages.errors.internal, { duration: Infinity });
      return;
    }
    if (confirm.kind === "block") toast.success(messages.adminUsers.blocked);
    if (confirm.kind === "unblock") toast.success(messages.adminUsers.unblocked);
    if (confirm.kind === "role") toast.success(messages.adminUsers.roleChanged);
    if (confirm.kind === "revoke") toast.success(messages.adminUsers.sessionsRevoked);
    setConfirm(null);
    void load();
  };

  const createManager = async (): Promise<void> => {
    setManagerBusy(true);
    setManagerError(null);
    const result = await postJson("/api/v1/admin/users", managerForm);
    setManagerBusy(false);
    if (!result.ok) {
      setManagerError(result.error?.message ?? messages.errors.internal);
      return;
    }
    toast.success(messages.adminUsers.managerCreated);
    setManagerOpen(false);
    setManagerForm({ name: "", email: "", password: "" });
    void load();
  };

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const isSuperAdmin = (user: UserRow) => user.role === "super_admin";

  const confirmTitle = confirm
    ? confirm.kind === "block"
      ? messages.adminUsers.confirmBlockTitle
      : confirm.kind === "unblock"
        ? messages.adminUsers.confirmUnblockTitle
        : confirm.kind === "role"
          ? messages.adminUsers.confirmRoleTitle
          : messages.adminUsers.confirmRevokeTitle
    : "";
  const confirmBody = confirm
    ? confirm.kind === "block"
      ? messages.adminUsers.confirmBlockBody
      : confirm.kind === "unblock"
        ? messages.adminUsers.confirmUnblockBody
        : confirm.kind === "role"
          ? messages.adminUsers.confirmRoleBody
          : messages.adminUsers.confirmRevokeBody
    : "";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-h3 font-semibold text-text">{messages.adminUsers.title}</h3>
        <Button type="button" onClick={() => setManagerOpen(true)}>
          <UserCog aria-hidden="true" />
          {messages.adminUsers.newManager}
        </Button>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div className="flex flex-1 flex-col gap-1">
          <Label htmlFor="user-search">{messages.adminUsers.searchPlaceholder}</Label>
          <Input
            id="user-search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder={messages.adminUsers.searchPlaceholder}
            type="search"
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="user-role-filter">{messages.adminUsers.role}</Label>
          <Select
            value={role || "all"}
            onValueChange={(v) => updateParam("role", v === "all" ? "" : v)}
          >
            <SelectTrigger id="user-role-filter" className="w-full lg:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{messages.adminUsers.roleAll}</SelectItem>
              <SelectItem value="student">{messages.adminRoles.student}</SelectItem>
              <SelectItem value="content_manager">{messages.adminRoles.content_manager}</SelectItem>
              <SelectItem value="super_admin">{messages.adminRoles.super_admin}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="user-verified-filter">{messages.adminUsers.emailVerified}</Label>
          <Select
            value={verified || "all"}
            onValueChange={(v) => updateParam("verified", v === "all" ? "" : v)}
          >
            <SelectTrigger id="user-verified-filter" className="w-full lg:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{messages.adminUsers.verifiedAll}</SelectItem>
              <SelectItem value="yes">{messages.adminUsers.verifiedYes}</SelectItem>
              <SelectItem value="no">{messages.adminUsers.verifiedNo}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="user-active-filter">{messages.adminUsers.activeYes}</Label>
          <Select
            value={active || "all"}
            onValueChange={(v) => updateParam("active", v === "all" ? "" : v)}
          >
            <SelectTrigger id="user-active-filter" className="w-full lg:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{messages.adminUsers.activeAll}</SelectItem>
              <SelectItem value="yes">{messages.adminUsers.activeYes}</SelectItem>
              <SelectItem value="no">{messages.adminUsers.activeNo}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {error ? (
        <p role="alert" className="text-small text-danger">
          {error}
        </p>
      ) : null}

      {loading ? (
        <UsersSkeleton />
      ) : rows.length === 0 ? (
        <EmptyState
          icon={<Users aria-hidden="true" />}
          title={messages.adminUsers.emptyTitle}
          description={messages.adminUsers.emptyHint}
        />
      ) : (
        <>
          <div className="hidden overflow-x-auto rounded-card border border-border bg-bg lg:block">
            <table className="w-full text-left text-small">
              <thead>
                <tr className="border-b border-border text-text-muted">
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminUsers.nameEmail}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminUsers.role}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminUsers.emailVerified}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminUsers.twoFactor}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminUsers.lastLogin}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    {messages.adminUsers.downloadsToday}
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    <span className="sr-only">{messages.adminUsers.actions}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((user) => (
                  <tr
                    key={user.id}
                    className="border-b border-border last:border-b-0 hover:bg-surface"
                  >
                    <td className="px-4 py-3">
                      <span className="font-medium text-text">{user.name}</span>
                      <span lang="en" className="block font-latin text-caption text-text-muted">
                        {user.email}
                      </span>
                      {!user.isActive ? (
                        <Badge variant="danger" className="mt-1">
                          <Ban aria-hidden="true" className="size-3" />
                          {messages.adminUsers.activeNo}
                        </Badge>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant={roleVariant(user.role)}>{roleLabel(user.role)}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      {user.emailVerified ? (
                        <span className="inline-flex items-center gap-1 text-success">
                          <Check aria-hidden="true" className="size-4" />
                          <span className="sr-only">{messages.adminUsers.verifiedBadge}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-danger">
                          <X aria-hidden="true" className="size-4" />
                          <span className="sr-only">{messages.adminUsers.unverifiedBadge}</span>
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {user.role === "super_admin" || user.role === "content_manager" ? (
                        user.hasTwoFactor ? (
                          <span className="inline-flex items-center gap-1 text-success">
                            <ShieldCheck aria-hidden="true" className="size-4" />
                            {messages.adminUsers.twoFactorOn}
                          </span>
                        ) : (
                          <span className="text-text-muted">
                            {messages.adminUsers.twoFactorOff}
                          </span>
                        )
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-3 text-text-muted">
                      {user.lastLoginAt
                        ? formatDateBn(new Date(user.lastLoginAt))
                        : messages.adminUsers.neverLoggedIn}
                    </td>
                    <td className="px-4 py-3 tabular-nums">
                      {formatNumberBn(user.downloadsToday)}
                    </td>
                    <td className="px-4 py-3">
                      {isSuperAdmin(user) ? (
                        <span className="text-caption text-text-muted">
                          {messages.adminUsers.superAdminReadOnly}
                        </span>
                      ) : (
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={messages.adminUsers.actions}
                            >
                              <ChevronDown aria-hidden="true" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onSelect={() => void openDetail(user)}>
                              <Eye aria-hidden="true" />
                              {messages.adminUsers.details}
                            </DropdownMenuItem>
                            {user.isActive ? (
                              <DropdownMenuItem
                                onSelect={() => setConfirm({ kind: "block", user })}
                              >
                                <Ban aria-hidden="true" />
                                {messages.adminUsers.block}
                              </DropdownMenuItem>
                            ) : (
                              <DropdownMenuItem
                                onSelect={() => setConfirm({ kind: "unblock", user })}
                              >
                                <Check aria-hidden="true" />
                                {messages.adminUsers.unblock}
                              </DropdownMenuItem>
                            )}
                            {user.role === "student" ? (
                              <DropdownMenuItem
                                onSelect={() =>
                                  setConfirm({ kind: "role", user, role: "content_manager" })
                                }
                              >
                                <UserCog aria-hidden="true" />
                                {messages.adminUsers.makeManager}
                              </DropdownMenuItem>
                            ) : null}
                            {user.role === "content_manager" ? (
                              <DropdownMenuItem
                                onSelect={() => setConfirm({ kind: "role", user, role: "student" })}
                              >
                                <UserRound aria-hidden="true" />
                                {messages.adminUsers.makeStudent}
                              </DropdownMenuItem>
                            ) : null}
                            <DropdownMenuItem onSelect={() => setConfirm({ kind: "revoke", user })}>
                              <KeyRound aria-hidden="true" />
                              {messages.adminUsers.revokeSessions}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <ul className="flex flex-col gap-3 lg:hidden">
            {rows.map((user) => (
              <li key={user.id}>
                <Card className="py-0">
                  <CardContent className="flex flex-col gap-2 px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate font-medium text-text">{user.name}</p>
                        <p lang="en" className="truncate font-latin text-caption text-text-muted">
                          {user.email}
                        </p>
                      </div>
                      <Badge variant={roleVariant(user.role)}>{roleLabel(user.role)}</Badge>
                    </div>
                    <p className="text-caption text-text-muted">
                      {user.emailVerified
                        ? messages.adminUsers.verifiedBadge
                        : messages.adminUsers.unverifiedBadge}
                      {" · "}
                      {user.lastLoginAt
                        ? formatDateBn(new Date(user.lastLoginAt))
                        : messages.adminUsers.neverLoggedIn}
                      {" · "}
                      {formatNumberBn(user.downloadsToday)} {messages.adminUsers.downloadsToday}
                    </p>
                    {!isSuperAdmin(user) ? (
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          onClick={() => void openDetail(user)}
                        >
                          <Eye aria-hidden="true" />
                          {messages.adminUsers.details}
                        </Button>
                        {user.isActive ? (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setConfirm({ kind: "block", user })}
                          >
                            <Ban aria-hidden="true" />
                            {messages.adminUsers.block}
                          </Button>
                        ) : (
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setConfirm({ kind: "unblock", user })}
                          >
                            <Check aria-hidden="true" />
                            {messages.adminUsers.unblock}
                          </Button>
                        )}
                      </div>
                    ) : (
                      <p className="text-caption text-text-muted">
                        {messages.adminUsers.superAdminReadOnly}
                      </p>
                    )}
                  </CardContent>
                </Card>
              </li>
            ))}
          </ul>

          <Pagination page={page} totalPages={totalPages} buildHref={buildHref} />
        </>
      )}

      <Dialog open={managerOpen} onOpenChange={setManagerOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{messages.adminUsers.newManager}</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-3">
            {managerError ? (
              <p role="alert" className="text-small text-danger">
                {managerError}
              </p>
            ) : null}
            <div className="flex flex-col gap-1">
              <Label htmlFor="manager-name">{messages.adminUsers.managerName}</Label>
              <Input
                id="manager-name"
                value={managerForm.name}
                onChange={(e) => setManagerForm((prev) => ({ ...prev, name: e.target.value }))}
                autoComplete="name"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="manager-email">{messages.adminUsers.managerEmail}</Label>
              <Input
                id="manager-email"
                type="email"
                lang="en"
                value={managerForm.email}
                onChange={(e) => setManagerForm((prev) => ({ ...prev, email: e.target.value }))}
                autoComplete="email"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="manager-password">{messages.adminUsers.managerPassword}</Label>
              <Input
                id="manager-password"
                type="password"
                value={managerForm.password}
                onChange={(e) => setManagerForm((prev) => ({ ...prev, password: e.target.value }))}
                autoComplete="new-password"
              />
              <p className="text-caption text-text-muted">
                {messages.adminUsers.managerPasswordHint}
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setManagerOpen(false)}
              disabled={managerBusy}
            >
              {messages.adminUsers.cancel}
            </Button>
            <Button type="button" onClick={() => void createManager()} loading={managerBusy}>
              {messages.adminUsers.createManager}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={detail !== null} onOpenChange={(open) => !open && setDetail(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{messages.adminUsers.detailTitle}</DialogTitle>
            <DialogDescription>
              {detail ? `${detail.name} · ${roleLabel(detail.role)}` : ""}
            </DialogDescription>
          </DialogHeader>
          {detailLoading ? (
            <p className="text-small text-text-muted">{messages.adminCommon.loading}</p>
          ) : detail ? (
            <dl className="flex flex-col gap-2 text-small">
              <div className="flex justify-between gap-3">
                <dt className="text-text-muted">{messages.adminUsers.nameEmail}</dt>
                <dd className="text-right">
                  <span className="font-medium text-text">{detail.name}</span>
                  <span lang="en" className="block font-latin text-caption text-text-muted">
                    {detail.email}
                  </span>
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-muted">{messages.adminUsers.phone}</dt>
                <dd lang="en" className="font-latin tabular-nums text-text">
                  {detail.phone ?? "—"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-muted">{messages.adminUsers.joined}</dt>
                <dd className="text-text">{formatDateBn(new Date(detail.createdAt))}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-muted">{messages.adminUsers.lastLogin}</dt>
                <dd className="text-text">
                  {detail.lastLoginAt
                    ? formatDateBn(new Date(detail.lastLoginAt))
                    : messages.adminUsers.neverLoggedIn}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-muted">{messages.adminUsers.totalDownloads}</dt>
                <dd className="tabular-nums text-text">{formatNumberBn(detail.totalDownloads)}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-text-muted">{messages.adminUsers.uploadedCount}</dt>
                <dd className="tabular-nums text-text">{formatNumberBn(detail.uploadedCount)}</dd>
              </div>
              {detail.collegeName ? (
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">{messages.adminUsers.college}</dt>
                  <dd className="text-text">{detail.collegeName}</dd>
                </div>
              ) : null}
            </dl>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="secondary" onClick={() => setDetail(null)}>
              {messages.adminUsers.close}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={confirmTitle}
        description={confirmBody}
        confirmLabel={messages.adminUsers.confirm}
        loading={busy}
        onConfirm={() => void runConfirm()}
      />
    </div>
  );
}

export function UsersSkeleton() {
  return (
    <div className="flex flex-col gap-3" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="h-16 animate-pulse rounded-card bg-surface-2" />
      ))}
    </div>
  );
}
