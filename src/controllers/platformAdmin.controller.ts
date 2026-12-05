import { Request, Response } from 'express';
import { asyncHandler } from '../utils/asyncHandler.js';
import { PlatformAdminService } from '../services/platformAdmin.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { ClientApprovalStatus } from '../types/index.js';

export const getClients = asyncHandler(async (req: Request, res: Response) => {
  const status = typeof req.query.status === 'string' ? req.query.status : undefined;
  const clients = await PlatformAdminService.getAllClients(status);
  res.status(200).json(ApiResponse.ok(clients, 'Client organizations retrieved successfully.'));
});

export const getClientById = asyncHandler(async (req: Request, res: Response) => {
  const client = await PlatformAdminService.getClientById(String(req.params.id));
  res.status(200).json(ApiResponse.ok(client, 'Client organization details retrieved.'));
});

export const createClient = asyncHandler(async (req: Request, res: Response) => {
  const client = await PlatformAdminService.createClient(req.body);
  res
    .status(201)
    .json(
      ApiResponse.created(
        client,
        `Client organization "${client.name}" registered and queued for Platform Admin approval.`
      )
    );
});

export const approveClient = asyncHandler(async (req: Request, res: Response) => {
  const client = await PlatformAdminService.updateApprovalStatus(String(req.params.id), {
    ...req.body,
    approvedBy: req.body.approvedBy || req.user?.name || 'Platform Admin'
  });

  const actionLabel =
    client.approvalStatus === ClientApprovalStatus.APPROVED
      ? 'approved'
      : client.approvalStatus === ClientApprovalStatus.REJECTED
      ? 'rejected'
      : client.approvalStatus === ClientApprovalStatus.SUSPENDED
      ? 'suspended'
      : 'updated to pending';

  res
    .status(200)
    .json(
      ApiResponse.ok(
        client,
        `Client "${client.name}" (${client.organizationCode}) has been ${actionLabel} successfully.`
      )
    );
});

export const allocateRoleModules = asyncHandler(async (req: Request, res: Response) => {
  const client = await PlatformAdminService.allocateRoleModules(
    String(req.params.id),
    req.body.roleModules
  );

  res
    .status(200)
    .json(
      ApiResponse.ok(
        client,
        `Role-based modules allocated successfully for "${client.name}".`
      )
    );
});

export const updateOrganizationRights = asyncHandler(async (req: Request, res: Response) => {
  const client = await PlatformAdminService.updateOrganizationRights(
    String(req.params.id),
    req.body.organizationRights
  );

  res
    .status(200)
    .json(
      ApiResponse.ok(
        client,
        `Organization rights updated successfully for "${client.name}".`
      )
    );
});

export const getRbacMetadata = asyncHandler(async (_req: Request, res: Response) => {
  const metadata = PlatformAdminService.getMetadata();
  res.status(200).json(ApiResponse.ok(metadata, 'RBAC metadata retrieved.'));
});

export const getRoles = asyncHandler(async (_req: Request, res: Response) => {
  const roles = await PlatformAdminService.getRoles();
  res.status(200).json(ApiResponse.ok(roles, 'Roles retrieved successfully.'));
});

export const createRole = asyncHandler(async (req: Request, res: Response) => {
  const role = await PlatformAdminService.createRole(req.body);
  res
    .status(201)
    .json(
      ApiResponse.created(
        role,
        `Role "${role.name}" (${role.code}) created with ${role.modules.length} module(s).`
      )
    );
});

export const updateRole = asyncHandler(async (req: Request, res: Response) => {
  const role = await PlatformAdminService.updateRole(String(req.params.id), req.body);
  res
    .status(200)
    .json(ApiResponse.ok(role, `Role "${role.name}" updated successfully.`));
});

export const deleteRole = asyncHandler(async (req: Request, res: Response) => {
  const role = await PlatformAdminService.deleteRole(String(req.params.id));
  res
    .status(200)
    .json(ApiResponse.ok(null, `Role "${role.name}" deleted successfully.`));
});

export const getUsers = asyncHandler(async (_req: Request, res: Response) => {
  const users = await PlatformAdminService.getUsers();
  res.status(200).json(ApiResponse.ok(users, 'Users retrieved successfully.'));
});

export const createPlatformUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await PlatformAdminService.createUser(req.body);
  res
    .status(201)
    .json(
      ApiResponse.created(
        user,
        `User "${user?.name}" created and mapped to role "${user?.role}".`
      )
    );
});

export const mapUserRole = asyncHandler(async (req: Request, res: Response) => {
  const user = await PlatformAdminService.mapUserRole(String(req.params.id), req.body);
  res
    .status(200)
    .json(
      ApiResponse.ok(
        user,
        `User "${user?.name}" mapped to role "${user?.role}" successfully.`
      )
    );
});

export const deletePlatformUser = asyncHandler(async (req: Request, res: Response) => {
  const user = await PlatformAdminService.deleteUser(String(req.params.id));
  res
    .status(200)
    .json(ApiResponse.ok(null, `User "${user.name}" deleted successfully.`));
});
