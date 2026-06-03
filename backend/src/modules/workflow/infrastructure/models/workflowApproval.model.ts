import { Schema, model, Document, Types } from 'mongoose';

export interface IWorkflowApproval extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  projectId: Types.ObjectId;
  stageId: Types.ObjectId;
  approverId: Types.ObjectId;
  approverRole: 'internal' | 'client';
  action: 'approved' | 'rejected' | 'rework';
  comments: string;
  createdAt: Date;
}

const workflowApprovalSchema = new Schema<IWorkflowApproval>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    stageId: { type: Schema.Types.ObjectId, ref: 'WorkflowStage', required: true, index: true },
    approverId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    approverRole: { type: String, enum: ['internal', 'client'], default: 'internal' },
    action: { type: String, enum: ['approved', 'rejected', 'rework'], required: true },
    comments: { type: String, default: '' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

workflowApprovalSchema.index({ organizationId: 1, projectId: 1, stageId: 1, createdAt: -1 });

export const WorkflowApprovalModel = model<IWorkflowApproval>('WorkflowApproval', workflowApprovalSchema);
