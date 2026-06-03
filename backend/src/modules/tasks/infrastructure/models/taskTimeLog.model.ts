import { Schema, model, Document, Types } from 'mongoose';

export interface ITaskTimeLog extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  taskId: Types.ObjectId;
  userId: Types.ObjectId;
  hours: number;
  description: string;
  loggedAt: Date;
  createdAt: Date;
}

const taskTimeLogSchema = new Schema<ITaskTimeLog>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    hours: { type: Number, required: true, min: 0.25, max: 24 },
    description: { type: String, default: '' },
    loggedAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

taskTimeLogSchema.index({ organizationId: 1, taskId: 1, loggedAt: -1 });
taskTimeLogSchema.index({ organizationId: 1, userId: 1, loggedAt: -1 });

export const TaskTimeLogModel = model<ITaskTimeLog>('TaskTimeLog', taskTimeLogSchema);
