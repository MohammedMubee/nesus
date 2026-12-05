import { AsyncLocalStorage } from 'node:async_hooks';
import { Request, Response, NextFunction } from 'express';
import { Schema } from 'mongoose';
import { Role } from '../types/index.js';

export interface OrgContextStore {
  organizationId: string | null;
  role?: string;
}

export const orgContextStorage = new AsyncLocalStorage<OrgContextStore>();

export const orgContextMiddleware = (req: Request, _res: Response, next: NextFunction): void => {
  const headerOrgId = (req.headers['x-organization-id'] as string) || null;
  const bodyOrgId = (req.body && typeof req.body.organizationId === 'string' && req.body.organizationId) || null;
  const organizationId = req.organizationId || headerOrgId || bodyOrgId || null;
  const role = req.user?.role;
  orgContextStorage.run({ organizationId, role }, () => next());
};

/**
 * Mongoose plugin that adds `organizationId` (String) and scopes
 * create, read, update, and delete operations to the active organization context.
 */
export function attachOrganizationScope(schema: Schema): void {
  schema.add({
    organizationId: {
      type: String,
      default: null,
      index: true
    }
  });

  const applyOrgFilter = function (this: any) {
    const store = orgContextStorage.getStore();
    if (!store?.organizationId) return;
    if (store.role === Role.PLATFORM_ADMIN && !store.organizationId) return;

    const currentQuery = this.getQuery ? this.getQuery() : {};
    if (currentQuery.organizationId === undefined) {
      this.where({ organizationId: store.organizationId });
    }
  };

  schema.pre('find', applyOrgFilter);
  schema.pre('findOne', applyOrgFilter);
  schema.pre('countDocuments', applyOrgFilter);
  schema.pre('findOneAndUpdate', applyOrgFilter);
  schema.pre('findOneAndDelete', applyOrgFilter);

  schema.pre('save', function (this: any) {
    const store = orgContextStorage.getStore();
    if (store?.organizationId && !this.organizationId) {
      this.organizationId = store.organizationId;
    }
  });
}
