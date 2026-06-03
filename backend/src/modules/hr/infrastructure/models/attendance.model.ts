import { Schema, model, Document, Types } from 'mongoose';
import { AttendanceStatus } from '@shared/constants/enums';

export interface IAttendance extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  userId: Types.ObjectId;
  date: Date;
  checkIn: Date | null;
  checkOut: Date | null;
  status: AttendanceStatus;
  workHours: number;
  location: { lat: number; lng: number } | null;
  notes: string;
  approvedBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const attendanceSchema = new Schema<IAttendance>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: Date, required: true, index: true },
    checkIn: { type: Date, default: null },
    checkOut: { type: Date, default: null },
    status: { type: String, enum: Object.values(AttendanceStatus), default: AttendanceStatus.PRESENT },
    workHours: { type: Number, default: 0 },
    location: {
      lat: { type: Number },
      lng: { type: Number },
    },
    notes: { type: String, default: '' },
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

attendanceSchema.index({ organizationId: 1, userId: 1, date: 1 }, { unique: true });
attendanceSchema.index({ organizationId: 1, date: 1, status: 1 });

export const AttendanceModel = model<IAttendance>('Attendance', attendanceSchema);
