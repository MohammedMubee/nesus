import { Router } from 'express';
import {
  getClients,
  getClientById,
  createClient,
  approveClient,
  allocateRoleModules,
  updateOrganizationRights,
  getRbacMetadata,
  getRoles,
  createRole,
  updateRole,
  deleteRole,
  getUsers,
  createPlatformUser,
  mapUserRole,
  deletePlatformUser
} from '../controllers/platformAdmin.controller.js';
import { validate } from '../middlewares/validate.middleware.js';
import {
  createClientOrgSchema,
  approveClientSchema,
  allocateRoleModulesSchema,
  updateOrgRightsSchema,
  createRoleSchema,
  updateRoleSchema,
  createPlatformUserSchema,
  mapUserRoleSchema
} from '../validators/platformAdmin.validator.js';

const router = Router();

router.get('/metadata', getRbacMetadata);
router.get('/clients', getClients);
router.get('/clients/:id', getClientById);
router.post('/clients', validate({ body: createClientOrgSchema }), createClient);
router.patch('/clients/:id/approval', validate({ body: approveClientSchema }), approveClient);
router.put(
  '/clients/:id/role-modules',
  validate({ body: allocateRoleModulesSchema }),
  allocateRoleModules
);
router.put(
  '/clients/:id/rights',
  validate({ body: updateOrgRightsSchema }),
  updateOrganizationRights
);

// Role Management Routes
router.get('/roles', getRoles);
router.post('/roles', validate({ body: createRoleSchema }), createRole);
router.put('/roles/:id', validate({ body: updateRoleSchema }), updateRole);
router.delete('/roles/:id', deleteRole);

// User-Role Mapping Routes
router.get('/users', getUsers);
router.post('/users', validate({ body: createPlatformUserSchema }), createPlatformUser);
router.patch('/users/:id/role', validate({ body: mapUserRoleSchema }), mapUserRole);
router.delete('/users/:id', deletePlatformUser);

export default router;
