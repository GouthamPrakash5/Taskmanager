import { Schema, model, Document, Types } from 'mongoose';

export interface ISalarySlip extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  userId: Types.ObjectId;
  month: number;
  year: number;
  components: Record<string, unknown>;
  grossSalary: number;
  netSalary: number;
  s3Key: string;
  generatedBy: Types.ObjectId;
  generatedAt: Date;
  createdAt: Date;
}

const salarySlipSchema = new Schema<ISalarySlip>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    month: { type: Number, required: true, min: 1, max: 12 },
    year: { type: Number, required: true },
    components: { type: Schema.Types.Mixed, default: {} },
    grossSalary: { type: Number, default: 0 },
    netSalary: { type: Number, default: 0 },
    s3Key: { type: String, default: '' },
    generatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    generatedAt: { type: Date, default: Date.now },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

salarySlipSchema.index({ organizationId: 1, userId: 1, year: 1, month: 1 }, { unique: true });

export const SalarySlipModel = model<ISalarySlip>('SalarySlip', salarySlipSchema);
