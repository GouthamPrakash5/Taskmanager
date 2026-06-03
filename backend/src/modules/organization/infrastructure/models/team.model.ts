import { Schema, model, Document, Types } from 'mongoose';
import { softDeletePlugin } from '@infrastructure/database/plugins/softDelete.plugin';

export interface ITeam extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  departmentId: Types.ObjectId;
  name: string;
  leadId: Types.ObjectId | null;
  memberIds: Types.ObjectId[];
  description: string;
  isActive: boolean;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const teamSchema = new Schema<ITeam>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department', required: true, index: true },
    name: { type: String, required: true, trim: true },
    leadId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    memberIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    description: { type: String, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

teamSchema.plugin(softDeletePlugin);

teamSchema.index(
  { organizationId: 1, departmentId: 1, name: 1 },
  { unique: true, partialFilterExpression: { deletedAt: null } },
);
teamSchema.index({ organizationId: 1, memberIds: 1 });

export const TeamModel = model<ITeam>('Team', teamSchema);
