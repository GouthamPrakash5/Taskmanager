import { Schema, model, Document, Types } from 'mongoose';
import { softDeletePlugin } from '@infrastructure/database/plugins/softDelete.plugin';
import { TaskPriority, TaskStatus } from '@shared/constants/enums';

export interface ITaskAttachment {
  name: string;
  s3Key: string;
  mimeType: string;
  size: number;
  uploadedBy: Types.ObjectId;
  uploadedAt: Date;
}

export interface ITask extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  taskId: string;
  title: string;
  description: string;
  acceptanceCriteria: string[];
  projectId: Types.ObjectId;
  sprintId: Types.ObjectId | null;
  assigneeId: Types.ObjectId | null;
  assigneeName: string;
  reporterId: Types.ObjectId;
  status: TaskStatus;
  priority: TaskPriority;
  startDate: Date | null;
  dueDate: Date | null;
  estimateHours: number;
  loggedHours: number;
  storyPoints: number;
  tags: string[];
  attachments: ITaskAttachment[];
  relatedTaskIds: Types.ObjectId[];
  position: number;
  isOverdue: boolean;
  completedAt: Date | null;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  createdBy: Types.ObjectId;
}

const taskSchema = new Schema<ITask>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    taskId: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '' },
    acceptanceCriteria: [{ type: String }],
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    sprintId: { type: Schema.Types.ObjectId, ref: 'Sprint', default: null, index: true },
    assigneeId: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    assigneeName: { type: String, default: '' },
    reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: Object.values(TaskStatus),
      default: TaskStatus.TODO,
      index: true,
    },
    priority: {
      type: String,
      enum: Object.values(TaskPriority),
      default: TaskPriority.MEDIUM,
    },
    startDate: { type: Date, default: null },
    dueDate: { type: Date, default: null },
    estimateHours: { type: Number, default: 0 },
    loggedHours: { type: Number, default: 0 },
    storyPoints: { type: Number, default: 0 },
    tags: [{ type: String }],
    attachments: [
      {
        name: String,
        s3Key: String,
        mimeType: String,
        size: Number,
        uploadedBy: { type: Schema.Types.ObjectId, ref: 'User' },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    relatedTaskIds: [{ type: Schema.Types.ObjectId, ref: 'Task' }],
    position: { type: Number, default: 0 },
    isOverdue: { type: Boolean, default: false },
    completedAt: { type: Date, default: null },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

taskSchema.plugin(softDeletePlugin);

taskSchema.index({ organizationId: 1, taskId: 1 }, { unique: true });
taskSchema.index({ organizationId: 1, projectId: 1, status: 1, position: 1 });
taskSchema.index({ organizationId: 1, sprintId: 1, status: 1 });
taskSchema.index({ organizationId: 1, assigneeId: 1, status: 1 });

export const TaskModel = model<ITask>('Task', taskSchema);
