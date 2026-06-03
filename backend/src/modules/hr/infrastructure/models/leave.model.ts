import { Schema, model, Document, Types } from 'mongoose';
import { softDeletePlugin } from '@infrastructure/database/plugins/softDelete.plugin';
import { LeaveStatus, LeaveType } from '@shared/constants/enums';

export interface ILeave extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  userId: Types.ObjectId;
  type: LeaveType;
  startDate: Date;
  endDate: Date;
  days: number;
  reason: string;
  status: LeaveStatus;
  approverId: Types.ObjectId | null;
  approvedAt: Date | null;
  rejectionReason: string;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const leaveSchema = new Schema<ILeave>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: Object.values(LeaveType), required: true },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true },
    days: { type: Number, required: true },
    reason: { type: String, default: '' },
    status: { type: String, enum: Object.values(LeaveStatus), default: LeaveStatus.PENDING, index: true },
    approverId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    approvedAt: { type: Date, default: null },
    rejectionReason: { type: String, default: '' },
  },
  { timestamps: true },
);

leaveSchema.plugin(softDeletePlugin);
leaveSchema.index({ organizationId: 1, userId: 1, status: 1 });
leaveSchema.index({ organizationId: 1, approverId: 1, status: 1 });

export const LeaveModel = model<ILeave>('Leave', leaveSchema);
