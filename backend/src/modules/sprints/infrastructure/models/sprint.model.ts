import { Schema, model, Document, Types } from 'mongoose';
import { softDeletePlugin } from '@infrastructure/database/plugins/softDelete.plugin';
import { SprintStatus } from '@shared/constants/enums';

export interface ISprintMetrics {
  totalTasks: number;
  completedTasks: number;
  totalStoryPoints: number;
  completedStoryPoints: number;
}

export interface ISprint extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  projectId: Types.ObjectId;
  name: string;
  goal: string;
  startDate: Date;
  endDate: Date;
  status: SprintStatus;
  completedAt: Date | null;
  metrics: ISprintMetrics;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const sprintSchema = new Schema<ISprint>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    name: { type: String, required: true, trim: true },
    goal: { type: String, default: '' },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    status: {
      type: String,
      enum: Object.values(SprintStatus),
      default: SprintStatus.PLANNED,
      index: true,
    },
    completedAt: { type: Date, default: null },
    metrics: {
      totalTasks: { type: Number, default: 0 },
      completedTasks: { type: Number, default: 0 },
      totalStoryPoints: { type: Number, default: 0 },
      completedStoryPoints: { type: Number, default: 0 },
    },
  },
  { timestamps: true },
);

sprintSchema.plugin(softDeletePlugin);

sprintSchema.index({ organizationId: 1, projectId: 1, status: 1 });
sprintSchema.index(
  { projectId: 1, status: 1 },
  { unique: true, partialFilterExpression: { status: SprintStatus.ACTIVE, deletedAt: null } },
);

export const SprintModel = model<ISprint>('Sprint', sprintSchema);
