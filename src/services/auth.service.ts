import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { ClientOrganization, DEFAULT_ROLE_MODULES } from '../models/ClientOrganization.js';
import { RoleDefinition } from '../models/RoleDefinition.js';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';
import { ClientApprovalStatus, Role } from '../types/index.js';

async function buildAuthPayload(user: any) {
  let org: any = null;
  if (user.organizationId) {
    org =
      typeof user.organizationId === 'object' && user.organizationId.name
        ? user.organizationId
        : await ClientOrganization.findById(user.organizationId);
  }

  const roleDef = await RoleDefinition.findOne({ code: user.role });
  const roleModules =
    org?.roleModules?.[user.role] ||
    roleDef?.modules ||
    (DEFAULT_ROLE_MODULES as Record<string, string[]>)[user.role] ||
    ['dashboard'];

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    organizationId: org ? org.id : null,
    organizationName: org ? org.name : null,
    organizationCode: org ? org.organizationCode : null,
    organizationStatus: org ? org.approvalStatus : null,
    roleModules,
    organizationRights: org?.organizationRights || null,
    createdAt: user.createdAt
  };
}

export class AuthService {
  static async register(data: {
    name: string;
    email: string;
    password: string;
    role?: string;
    organizationId?: string;
    organizationName?: string;
    organizationCode?: string;
    industry?: string;
  }) {
    const existing = await User.findOne({ email: data.email.toLowerCase() });
    if (existing) {
      throw ApiError.conflict('An account with this email already exists.');
    }

    let orgId = data.organizationId || null;
    let assignedRole = (data.role || Role.SALES_REP).toUpperCase();

    if (data.organizationName) {
      const code =
        data.organizationCode?.trim().toUpperCase() ||
        `ORG-${data.organizationName.replace(/[^a-zA-Z0-9]/g, '').slice(0, 6).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

      const createdOrg = await ClientOrganization.create({
        name: data.organizationName.trim(),
        organizationCode: code,
        contactName: data.name.trim(),
        contactEmail: data.email.toLowerCase().trim(),
        industry: data.industry || 'Enterprise',
        approvalStatus: ClientApprovalStatus.PENDING,
        approvalNotes: 'Registered via organization sign-up. Awaiting Platform Admin approval.',
        roleModules: { ...DEFAULT_ROLE_MODULES }
      });
      orgId = createdOrg.id;
      assignedRole = Role.ADMIN;
    }

    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(data.password, salt);

    const user = await User.create({
      name: data.name,
      email: data.email.toLowerCase(),
      password: passwordHash,
      role: assignedRole as Role,
      organizationId: orgId as any
    });

    const userPayload = await buildAuthPayload(user);
    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        organizationId: userPayload.organizationId
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
    );

    return {
      user: userPayload,
      token
    };
  }

  static async login(email: string, password: string) {
    const user = await User.findOne({ email: email.toLowerCase() }).populate('organizationId');
    if (!user) {
      throw ApiError.unauthorized('Invalid email or password.');
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw ApiError.unauthorized('Invalid email or password.');
    }

    const userPayload = await buildAuthPayload(user);

    if (
      user.role !== Role.PLATFORM_ADMIN &&
      userPayload.organizationStatus &&
      userPayload.organizationStatus !== ClientApprovalStatus.APPROVED
    ) {
      throw ApiError.forbidden(
        `Your organization "${userPayload.organizationName}" is currently ${userPayload.organizationStatus}. Please contact Platform Admin for approval.`
      );
    }

    const token = jwt.sign(
      {
        id: user.id,
        email: user.email,
        role: user.role,
        organizationId: userPayload.organizationId
      },
      env.JWT_SECRET,
      { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] }
    );

    return {
      user: userPayload,
      token
    };
  }

  static async getProfile(userId: string) {
    const user = await User.findById(userId).select('-password').populate('organizationId');
    if (!user) {
      throw ApiError.notFound('User not found.');
    }

    return buildAuthPayload(user);
  }
}
