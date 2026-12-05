import mongoose, { Schema, Document } from 'mongoose';
import { ClientApprovalStatus, CrmModule, OrganizationRights, Role } from '../types/index.js';

export type RoleModulesMap = Record<string, CrmModule[]>;

export interface IClientOrganization extends Document {
  id: string;
  name: string;
  organizationCode: string;
  contactName: string;
  contactEmail: string;
  industry?: string;
  website?: string;
  approvalStatus: ClientApprovalStatus;
  approvedBy?: string | null;
  approvedAt?: Date | null;
  approvalNotes?: string | null;
  roleModules: RoleModulesMap;
  organizationRights: OrganizationRights;
  createdAt: Date;
  updatedAt: Date;
}

export const DEFAULT_ROLE_MODULES: RoleModulesMap = {
  [Role.PLATFORM_ADMIN]: Object.values(CrmModule),
  [Role.ADMIN]: [
    CrmModule.DASHBOARD,
    CrmModule.LEADS,
    CrmModule.CONTACTS,
    CrmModule.DEALS,
    CrmModule.COMPANIES,
    CrmModule.QUOTES,
    CrmModule.TICKETS,
    CrmModule.CAMPAIGNS,
    CrmModule.TASKS,
    CrmModule.ANALYTICS,
    CrmModule.SETTINGS
  ],
  [Role.MANAGER]: [
    CrmModule.DASHBOARD,
    CrmModule.LEADS,
    CrmModule.CONTACTS,
    CrmModule.DEALS,
    CrmModule.COMPANIES,
    CrmModule.QUOTES,
    CrmModule.TICKETS,
    CrmModule.TASKS,
    CrmModule.ANALYTICS
  ],
  [Role.SALES_REP]: [
    CrmModule.DASHBOARD,
    CrmModule.LEADS,
    CrmModule.CONTACTS,
    CrmModule.DEALS,
    CrmModule.TASKS
  ]
};

const organizationRightsSchema = new Schema<OrganizationRights>(
  {
    canView: { type: Boolean, default: true },
    canCreate: { type: Boolean, default: true },
    canEdit: { type: Boolean, default: true },
    canDelete: { type: Boolean, default: false },
    canExport: { type: Boolean, default: true },
    canManageUsers: { type: Boolean, default: true },
    canApproveDeals: { type: Boolean, default: false },
    maxUsers: { type: Number, default: 25, min: 1 }
  },
  { _id: false }
);

const clientOrganizationSchema = new Schema<IClientOrganization>(
  {
    name: { type: String, required: true, trim: true },
    organizationCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    contactName: { type: String, required: true, trim: true },
    contactEmail: { type: String, required: true, lowercase: true, trim: true },
    industry: { type: String, trim: true, default: 'Enterprise' },
    website: { type: String, trim: true },
    approvalStatus: {
      type: String,
      enum: Object.values(ClientApprovalStatus),
      default: ClientApprovalStatus.PENDING
    },
    approvedBy: { type: String, default: null },
    approvedAt: { type: Date, default: null },
    approvalNotes: { type: String, default: null },
    roleModules: {
      type: Schema.Types.Mixed,
      default: () => ({ ...DEFAULT_ROLE_MODULES })
    },
    organizationRights: {
      type: organizationRightsSchema,
      default: () => ({
        canView: true,
        canCreate: true,
        canEdit: true,
        canDelete: false,
        canExport: true,
        canManageUsers: true,
        canApproveDeals: false,
        maxUsers: 25
      })
    }
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret: Record<string, any>) => {
        ret.id = ret._id ? ret._id.toString() : ret.id;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    },
    toObject: {
      virtuals: true,
      transform: (_doc, ret: Record<string, any>) => {
        ret.id = ret._id ? ret._id.toString() : ret.id;
        delete ret._id;
        delete ret.__v;
        return ret;
      }
    }
  }
);

export const ClientOrganization = mongoose.model<IClientOrganization>(
  'ClientOrganization',
  clientOrganizationSchema,
  'client_organizations'
);
