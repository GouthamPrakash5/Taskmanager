import { Schema, model, Document, Types } from 'mongoose';
import { TaskHistoryAction } from '@shared/constants/enums';

export interface ITaskHistory extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  taskId: Types.ObjectId;
  actorId: Types.ObjectId;
  action: TaskHistoryAction | string;
  field: string;
  oldValue: unknown;
  newValue: unknown;
  metadata: Record<string, unknown>;
  createdAt: Date;
}

const taskHistorySchema = new Schema<ITaskHistory>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true, index: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: { type: String, enum: Object.values(TaskHistoryAction), required: true },
    field: { type: String, default: '' },
    oldValue: { type: Schema.Types.Mixed, default: null },
    newValue: { type: Schema.Types.Mixed, default: null },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

taskHistorySchema.index({ organizationId: 1, taskId: 1, createdAt: -1 });

export const TaskHistoryModel = model<ITaskHistory>('TaskHistory', taskHistorySchema);
