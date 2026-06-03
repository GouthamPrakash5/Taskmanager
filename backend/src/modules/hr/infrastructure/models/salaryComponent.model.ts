import { Schema, model, Document, Types } from 'mongoose';

export interface ISalaryAllowance {
  name: string;
  amount: number;
}

export interface ISalaryComponent extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  userId: Types.ObjectId;
  effectiveFrom: Date;
  components: {
    basic: number;
    hra: number;
    allowances: ISalaryAllowance[];
    deductions: ISalaryAllowance[];
  };
  grossSalary: number;
  netSalary: number;
  currency: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const salaryComponentSchema = new Schema<ISalaryComponent>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    effectiveFrom: { type: Date, required: true },
    components: {
      basic: { type: Number, default: 0 },
      hra: { type: Number, default: 0 },
      allowances: [{ name: String, amount: Number }],
      deductions: [{ name: String, amount: Number }],
    },
    grossSalary: { type: Number, default: 0 },
    netSalary: { type: Number, default: 0 },
    currency: { type: String, default: 'USD' },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

salaryComponentSchema.index({ organizationId: 1, userId: 1, isActive: 1 });

export const SalaryComponentModel = model<ISalaryComponent>('SalaryComponent', salaryComponentSchema);
