import { Schema, model, Document, Types } from 'mongoose';
import { softDeletePlugin } from '@infrastructure/database/plugins/softDelete.plugin';
import { ProjectStatus } from '@shared/constants/enums';

export interface IProject extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  name: string;
  description: string;
  clientId: Types.ObjectId | null;
  teamLeadId: Types.ObjectId;
  status: ProjectStatus;
  startDate: Date | null;
  endDate: Date | null;
  tags: string[];
  settings: { taskPrefix: string; ticketPrefix: string };
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  createdBy: Types.ObjectId;
}

const projectSchema = new Schema<IProject>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    name: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    clientId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    teamLeadId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: Object.values(ProjectStatus),
      default: ProjectStatus.PLANNED,
      index: true,
    },
    startDate: { type: Date, default: null },
    endDate: { type: Date, default: null },
    tags: [{ type: String }],
    settings: {
      taskPrefix: { type: String, default: 'TASK' },
      ticketPrefix: { type: String, default: 'TKT' },
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

projectSchema.plugin(softDeletePlugin);

projectSchema.index({ organizationId: 1, status: 1 });
projectSchema.index({ organizationId: 1, teamLeadId: 1 });
projectSchema.index({ organizationId: 1, clientId: 1 });

export const ProjectModel = model<IProject>('Project', projectSchema);
