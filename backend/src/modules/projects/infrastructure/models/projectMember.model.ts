import { Schema, model, Document, Types } from 'mongoose';

export interface IProjectMember extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  projectId: Types.ObjectId;
  userId: Types.ObjectId;
  role: 'lead' | 'member' | 'viewer' | 'client';
  joinedAt: Date;
  createdAt: Date;
}

const projectMemberSchema = new Schema<IProjectMember>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    role: { type: String, enum: ['lead', 'member', 'viewer', 'client'], default: 'member' },
    joinedAt: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

projectMemberSchema.index({ organizationId: 1, projectId: 1, userId: 1 }, { unique: true });
projectMemberSchema.index({ organizationId: 1, userId: 1 });

export const ProjectMemberModel = model<IProjectMember>('ProjectMember', projectMemberSchema);
