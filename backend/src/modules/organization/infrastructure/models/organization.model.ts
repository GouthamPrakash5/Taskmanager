import { Schema, model, Document, Types } from 'mongoose';

export interface IOrganization extends Document {
  _id: Types.ObjectId;
  name: string;
  slug: string;
  plan: string;
  settings: {
    timezone: string;
    dateFormat: string;
    workingHours: { start: string; end: string };
    leavePolicy: { annualDays: number };
  };
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const organizationSchema = new Schema<IOrganization>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, lowercase: true, trim: true },
    plan: { type: String, default: 'starter', enum: ['free', 'starter', 'enterprise'] },
    settings: {
      timezone: { type: String, default: 'UTC' },
      dateFormat: { type: String, default: 'YYYY-MM-DD' },
      workingHours: {
        start: { type: String, default: '09:00' },
        end: { type: String, default: '18:00' },
      },
      leavePolicy: {
        annualDays: { type: Number, default: 20 },
      },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

organizationSchema.index({ slug: 1 }, { unique: true });

export const OrganizationModel = model<IOrganization>('Organization', organizationSchema);
