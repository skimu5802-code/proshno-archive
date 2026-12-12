import { z } from "zod";

export const userRoleSchema = z.enum(["student", "content_manager", "super_admin"]);

export const userListQuerySchema = z.object({
  search: z.string().trim().max(120).optional(),
  role: userRoleSchema.optional(),
  verified: z.enum(["yes", "no"]).optional(),
  active: z.enum(["yes", "no"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const managerCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(255),
  password: z.string().min(8).max(128),
});

export const userBlockSchema = z.object({
  isActive: z.boolean(),
});

export const userRoleChangeSchema = z.object({
  role: z.enum(["student", "content_manager"]),
});

export const managerDepartmentsSchema = z.object({
  departmentIds: z.array(z.string().regex(/^\d+$/)).max(200),
});

export const settingsGeneralSchema = z.object({
  registrationOpen: z.boolean(),
  googleLoginEnabled: z.boolean(),
});

export const settingsDownloadSchema = z.object({
  questionPrice: z.coerce.number().min(0).max(100000),
  dailyDownloadLimit: z.coerce.number().int().min(0).max(10000),
  maxUploadMb: z.coerce.number().int().min(1).max(200),
  watermarkText: z.string().trim().max(120),
});

export const auditListQuerySchema = z.object({
  actorId: z.string().regex(/^\d+$/).optional(),
  action: z.string().trim().min(1).max(80).optional(),
  entityType: z.string().trim().min(1).max(80).optional(),
  from: z.string().trim().optional(),
  to: z.string().trim().optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export type UserListQuery = z.infer<typeof userListQuerySchema>;
export type ManagerCreateInput = z.infer<typeof managerCreateSchema>;
export type SettingsGeneralInput = z.infer<typeof settingsGeneralSchema>;
export type SettingsDownloadInput = z.infer<typeof settingsDownloadSchema>;
export type AuditListQuery = z.infer<typeof auditListQuerySchema>;
