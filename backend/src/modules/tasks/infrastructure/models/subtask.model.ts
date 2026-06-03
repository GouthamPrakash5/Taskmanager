import { Schema, model, Document, Types } from 'mongoose';
import { softDeletePlugin } from '@infrastructure/database/plugins/softDelete.plugin';

export interface ISubtask extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  taskId: Types.ObjectId;
  title: string;
  isCompleted: boolean;
  assigneeId: Types.ObjectId | null;
  position: number;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const subtaskSchema = new Schema<ISubtask>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true, index: true },
    title: { type: String, required: true, trim: true },
    isCompleted: { type: Boolean, default: false },
    assigneeId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    position: { type: Number, default: 0 },
  },
  { timestamps: true },
);

subtaskSchema.plugin(softDeletePlugin);
subtaskSchema.index({ organizationId: 1, taskId: 1, position: 1 });

export const SubtaskModel = model<ISubtask>('Subtask', subtaskSchema);
