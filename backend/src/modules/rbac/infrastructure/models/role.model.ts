import { Schema, model, Document, Types } from 'mongoose';
import { UserRole } from '@shared/constants/enums';

export interface IRole extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId | null;
  name: string;
  slug: UserRole | string;
  description: string;
  permissions: string[];
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const roleSchema = new Schema<IRole>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', default: null, index: true },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    permissions: [{ type: String }],
    isSystem: { type: Boolean, default: false },
  },
  { timestamps: true },
);

roleSchema.index({ organizationId: 1, slug: 1 }, { unique: true });

export const RoleModel = model<IRole>('Role', roleSchema);
