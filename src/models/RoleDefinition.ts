import mongoose, { Schema, Document } from 'mongoose';
import { CrmModule } from '../types/index.js';

export interface IRoleDefinition extends Document {
  id: string;
  name: string;
  code: string;
  description: string;
  modules: CrmModule[];
  isSystem: boolean;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const roleDefinitionSchema = new Schema<IRoleDefinition>(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    description: { type: String, trim: true, default: '' },
    modules: {
      type: [String],
      enum: Object.values(CrmModule),
      default: [CrmModule.DASHBOARD]
    },
    isSystem: { type: Boolean, default: false },
    isActive: { type: Boolean, default: true }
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

export const RoleDefinition = mongoose.model<IRoleDefinition>(
  'RoleDefinition',
  roleDefinitionSchema,
  'role_definitions'
);
