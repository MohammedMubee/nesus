import bcrypt from 'bcryptjs';
import {
  ClientOrganization,
  DEFAULT_ROLE_MODULES,
  IClientOrganization,
  RoleModulesMap
} from '../models/ClientOrganization.js';
import { RoleDefinition, IRoleDefinition } from '../models/RoleDefinition.js';
import { User } from '../models/User.js';
import { ClientApprovalStatus, CrmModule, OrganizationRights, Role } from '../types/index.js';
import { ApiError } from '../utils/ApiError.js';

export class PlatformAdminService {
  static async getAllClients(status?: string): Promise<IClientOrganization[]> {
    const query: Record<string, any> = {};
    if (status && status !== 'ALL') {
      query.approvalStatus = status.toUpperCase();
    }
    return ClientOrganization.find(query).sort({ createdAt: -1 });
  }

  static async getClientById(id: string): Promise<IClientOrganization> {
    const client = await ClientOrganization.findById(id);
    if (!client) {
      throw ApiError.notFound('Client organization not found.');
    }
    return client;
  }

  static async createClient(data: {
    name: string;
    organizationCode?: string;
    contactName: string;
    contactEmail: string;
    industry?: string;
    website?: string;
    approvalNotes?: string;
  }): Promise<IClientOrganization> {
    const generatedCode =
      data.organizationCode?.trim().toUpperCase() ||
      `ORG-${data.name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const existing = await ClientOrganization.findOne({ organizationCode: generatedCode });
    if (existing) {
      throw ApiError.conflict(`Organization code "${generatedCode}" already exists.`);
    }

    return ClientOrganization.create({
      name: data.name,
      organizationCode: generatedCode,
      contactName: data.contactName,
      contactEmail: data.contactEmail,
      industry: data.industry || 'Enterprise',
      website: data.website || '',
      approvalStatus: ClientApprovalStatus.PENDING,
      approvalNotes: data.approvalNotes || 'Awaiting Platform Admin review.',
      roleModules: { ...DEFAULT_ROLE_MODULES }
    });
  }

  static async updateApprovalStatus(
    id: string,
    payload: {
      approvalStatus: ClientApprovalStatus;
      approvalNotes?: string;
      approvedBy?: string;
    }
  ): Promise<IClientOrganization> {
    const client = await ClientOrganization.findById(id);
    if (!client) {
      throw ApiError.notFound('Client organization not found.');
    }

    client.approvalStatus = payload.approvalStatus;
    client.approvedBy = payload.approvedBy || 'Platform Admin';
    client.approvedAt = new Date();
    if (payload.approvalNotes !== undefined) {
      client.approvalNotes = payload.approvalNotes;
    }

    await client.save();
    return client;
  }

  static async allocateRoleModules(
    id: string,
    roleModules: RoleModulesMap
  ): Promise<IClientOrganization> {
    const client = await ClientOrganization.findById(id);
    if (!client) {
      throw ApiError.notFound('Client organization not found.');
    }

    client.roleModules = {
      ...(client.roleModules || DEFAULT_ROLE_MODULES),
      ...roleModules
    };
    client.markModified('roleModules');
    await client.save();
    return client;
  }

  static async updateOrganizationRights(
    id: string,
    organizationRights: OrganizationRights
  ): Promise<IClientOrganization> {
    const client = await ClientOrganization.findById(id);
    if (!client) {
      throw ApiError.notFound('Client organization not found.');
    }

    client.organizationRights = organizationRights;
    await client.save();
    return client;
  }

  static getMetadata() {
    return {
      roles: Object.values(Role),
      modules: Object.values(CrmModule),
      approvalStatuses: Object.values(ClientApprovalStatus),
      defaultRoleModules: DEFAULT_ROLE_MODULES
    };
  }

  static async ensureDefaultRoles(): Promise<void> {
    const count = await RoleDefinition.countDocuments();
    if (count > 0) return;

    const defaults = [
      {
        name: 'Platform Admin',
        code: Role.PLATFORM_ADMIN,
        description: 'Full platform control: approve clients, create roles, map users & grant rights',
        modules: DEFAULT_ROLE_MODULES[Role.PLATFORM_ADMIN],
        isSystem: true
      },
      {
        name: 'Organization Admin',
        code: Role.ADMIN,
        description: 'Manage organization-wide CRM operations & team settings',
        modules: DEFAULT_ROLE_MODULES[Role.ADMIN],
        isSystem: true
      },
      {
        name: 'Sales Manager',
        code: Role.MANAGER,
        description: 'Oversee pipeline, quotes, tickets & analytics',
        modules: DEFAULT_ROLE_MODULES[Role.MANAGER],
        isSystem: true
      },
      {
        name: 'Sales Representative',
        code: Role.SALES_REP,
        description: 'Manage assigned leads, contacts, deals & tasks',
        modules: DEFAULT_ROLE_MODULES[Role.SALES_REP],
        isSystem: true
      }
    ];

    await RoleDefinition.insertMany(defaults);
  }

  static async getRoles(): Promise<IRoleDefinition[]> {
    await this.ensureDefaultRoles();
    return RoleDefinition.find().sort({ isSystem: -1, createdAt: 1 });
  }

  static async createRole(data: {
    name: string;
    code?: string;
    description?: string;
    modules: CrmModule[];
  }): Promise<IRoleDefinition> {
    await this.ensureDefaultRoles();
    const code = (
      data.code?.trim() ||
      data.name.trim().replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '')
    ).toUpperCase();

    const existing = await RoleDefinition.findOne({ code });
    if (existing) {
      throw ApiError.conflict(`Role with code "${code}" already exists.`);
    }

    return RoleDefinition.create({
      name: data.name.trim(),
      code,
      description: data.description?.trim() || '',
      modules: data.modules,
      isSystem: false,
      isActive: true
    });
  }

  static async updateRole(
    id: string,
    data: Partial<{
      name: string;
      code: string;
      description: string;
      modules: CrmModule[];
      isActive: boolean;
    }>
  ): Promise<IRoleDefinition> {
    const role = await RoleDefinition.findById(id);
    if (!role) {
      throw ApiError.notFound('Role definition not found.');
    }

    if (data.name !== undefined) role.name = data.name.trim();
    if (data.description !== undefined) role.description = data.description.trim();
    if (data.modules !== undefined) role.modules = data.modules;
    if (data.isActive !== undefined) role.isActive = data.isActive;

    await role.save();
    return role;
  }

  static async deleteRole(id: string): Promise<IRoleDefinition> {
    const role = await RoleDefinition.findById(id);
    if (!role) {
      throw ApiError.notFound('Role definition not found.');
    }
    if (role.isSystem) {
      throw ApiError.badRequest(`System role "${role.name}" cannot be deleted.`);
    }
    await role.deleteOne();
    return role;
  }

  static async getUsers() {
    return User.find()
      .select('-password')
      .populate('organizationId', 'name organizationCode')
      .sort({ createdAt: -1 });
  }

  static async createUser(data: {
    name: string;
    email: string;
    password?: string;
    role: string;
    organizationId?: string | null;
  }) {
    const existing = await User.findOne({ email: data.email.toLowerCase() });
    if (existing) {
      throw ApiError.conflict(`A user with email "${data.email}" already exists.`);
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(data.password || 'User@123', salt);

    const created = await User.create({
      name: data.name.trim(),
      email: data.email.toLowerCase().trim(),
      password: passwordHash,
      role: data.role.toUpperCase().trim() as Role,
      organizationId: (data.organizationId || null) as any
    });

    return User.findById(created.id)
      .select('-password')
      .populate('organizationId', 'name organizationCode');
  }

  static async mapUserRole(
    userId: string,
    payload: { role: string; organizationId?: string | null }
  ) {
    const user = await User.findById(userId);
    if (!user) {
      throw ApiError.notFound('User not found.');
    }

    user.role = payload.role.toUpperCase().trim() as Role;
    if (payload.organizationId !== undefined) {
      user.organizationId = payload.organizationId ? (payload.organizationId as any) : null;
    }

    await user.save();
    return User.findById(user.id)
      .select('-password')
      .populate('organizationId', 'name organizationCode');
  }

  static async deleteUser(userId: string) {
    const user = await User.findById(userId);
    if (!user) {
      throw ApiError.notFound('User not found.');
    }
    await user.deleteOne();
    return user;
  }
}
