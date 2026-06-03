import { Schema, model, Document, Types } from 'mongoose';
import { softDeletePlugin } from '@infrastructure/database/plugins/softDelete.plugin';

export interface IEmployeeProfile extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  userId: Types.ObjectId;
  employeeId: string;
  dateOfJoining: Date | null;
  dateOfBirth: Date | null;
  gender: string | null;
  address: {
    street: string;
    city: string;
    state: string;
    country: string;
    zip: string;
  };
  emergencyContact: {
    name: string;
    phone: string;
    relation: string;
  };
  designation: string;
  employmentType: string;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const employeeProfileSchema = new Schema<IEmployeeProfile>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    employeeId: { type: String, required: true, trim: true },
    dateOfJoining: { type: Date, default: null },
    dateOfBirth: { type: Date, default: null },
    gender: { type: String, default: null },
    address: {
      street: { type: String, default: '' },
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      country: { type: String, default: '' },
      zip: { type: String, default: '' },
    },
    emergencyContact: {
      name: { type: String, default: '' },
      phone: { type: String, default: '' },
      relation: { type: String, default: '' },
    },
    designation: { type: String, default: '' },
    employmentType: {
      type: String,
      default: 'full_time',
      enum: ['full_time', 'contract', 'intern'],
    },
  },
  { timestamps: true },
);

employeeProfileSchema.plugin(softDeletePlugin);

employeeProfileSchema.index({ organizationId: 1, userId: 1 }, { unique: true });
employeeProfileSchema.index({ organizationId: 1, employeeId: 1 }, { unique: true });

export const EmployeeProfileModel = model<IEmployeeProfile>('EmployeeProfile', employeeProfileSchema);
