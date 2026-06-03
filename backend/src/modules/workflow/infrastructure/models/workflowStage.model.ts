import { Schema, model, Document, Types } from 'mongoose';
import { WorkflowStage, WorkflowStageStatus } from '@shared/constants/enums';

export interface IWorkflowStage extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  projectId: Types.ObjectId;
  stage: WorkflowStage;
  order: number;
  status: WorkflowStageStatus;
  assigneeIds: Types.ObjectId[];
  startedAt: Date | null;
  submittedAt: Date | null;
  completedAt: Date | null;
  notes: string;
  attachments: { name: string; s3Key: string }[];
  createdAt: Date;
  updatedAt: Date;
}

const workflowStageSchema = new Schema<IWorkflowStage>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    stage: { type: String, enum: Object.values(WorkflowStage), required: true },
    order: { type: Number, required: true },
    status: {
      type: String,
      enum: Object.values(WorkflowStageStatus),
      default: WorkflowStageStatus.NOT_STARTED,
    },
    assigneeIds: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    startedAt: { type: Date, default: null },
    submittedAt: { type: Date, default: null },
    completedAt: { type: Date, default: null },
    notes: { type: String, default: '' },
    attachments: [{ name: String, s3Key: String }],
  },
  { timestamps: true },
);

workflowStageSchema.index({ organizationId: 1, projectId: 1, order: 1 }, { unique: true });

export const WorkflowStageModel = model<IWorkflowStage>('WorkflowStage', workflowStageSchema);
