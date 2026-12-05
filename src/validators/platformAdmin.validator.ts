import { z } from 'zod';
import { ClientApprovalStatus, CrmModule } from '../types/index.js';

const crmModuleValues = Object.values(CrmModule) as [string, ...string[]];

export const createClientOrgSchema = z.object({
  name: z.string().min(2, 'Client organization name is required'),
  organizationCode: z.string().min(2, 'Organization code is required').optional(),
  contactName: z.string().min(2, 'Primary contact name is required'),
  contactEmail: z.string().email('Valid contact email is required'),
  industry: z.string().optional(),
  website: z.string().optional(),
  approvalNotes: z.string().optional()
});

export const approveClientSchema = z.object({
  approvalStatus: z.nativeEnum(ClientApprovalStatus),
  approvalNotes: z.string().optional(),
  approvedBy: z.string().optional()
});

export const allocateRoleModulesSchema = z.object({
  roleModules: z.record(z.string(), z.array(z.enum(crmModuleValues)))
});

export const updateOrgRightsSchema = z.object({
  organizationRights: z.object({
    canView: z.boolean(),
    canCreate: z.boolean(),
    canEdit: z.boolean(),
    canDelete: z.boolean(),
    canExport: z.boolean(),
    canManageUsers: z.boolean(),
    canApproveDeals: z.boolean(),
    maxUsers: z.number().int().min(1).max(10000)
  })
});

export const createRoleSchema = z.object({
  name: z.string().min(2, 'Role name is required'),
  code: z.string().min(2).optional(),
  description: z.string().optional(),
  modules: z.array(z.enum(crmModuleValues)).min(1, 'Select at least one module')
});

export const updateRoleSchema = createRoleSchema.partial().extend({
  isActive: z.boolean().optional()
});

export const createPlatformUserSchema = z.object({
  name: z.string().min(2, 'User name is required'),
  email: z.string().email('Valid email is required'),
  password: z.string().min(6).optional(),
  role: z.string().min(2, 'Role is required'),
  organizationId: z.string().nullable().optional()
});

export const mapUserRoleSchema = z.object({
  role: z.string().min(2, 'Role is required'),
  organizationId: z.string().nullable().optional()
});
