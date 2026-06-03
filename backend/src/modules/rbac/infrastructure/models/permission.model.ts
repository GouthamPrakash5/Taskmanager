import { Schema, model, Document } from 'mongoose';

export interface IPermission extends Document {
  slug: string;
  name: string;
  module: string;
  description: string;
  createdAt: Date;
}

const permissionSchema = new Schema<IPermission>(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    module: { type: String, required: true, index: true },
    description: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const PermissionModel = model<IPermission>('Permission', permissionSchema);
