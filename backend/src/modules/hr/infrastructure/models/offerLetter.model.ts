import { Schema, model, Document, Types } from 'mongoose';
import { OfferLetterStatus } from '@shared/constants/enums';

export interface IOfferLetter extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  candidateName: string;
  candidateEmail: string;
  position: string;
  departmentId: Types.ObjectId | null;
  joiningDate: Date | null;
  salary: number;
  templateId: Types.ObjectId | null;
  content: string;
  s3Key: string;
  status: OfferLetterStatus;
  sentAt: Date | null;
  sentBy: Types.ObjectId | null;
  createdAt: Date;
  updatedAt: Date;
}

const offerLetterSchema = new Schema<IOfferLetter>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    candidateName: { type: String, required: true, trim: true },
    candidateEmail: { type: String, required: true, trim: true, lowercase: true },
    position: { type: String, required: true, trim: true },
    departmentId: { type: Schema.Types.ObjectId, ref: 'Department', default: null },
    joiningDate: { type: Date, default: null },
    salary: { type: Number, default: 0, min: 0 },
    templateId: { type: Schema.Types.ObjectId, default: null },
    content: { type: String, default: '' },
    s3Key: { type: String, default: '' },
    status: {
      type: String,
      enum: Object.values(OfferLetterStatus),
      default: OfferLetterStatus.DRAFT,
      index: true,
    },
    sentAt: { type: Date, default: null },
    sentBy: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true },
);

offerLetterSchema.index({ organizationId: 1, status: 1, createdAt: -1 });
offerLetterSchema.index({ organizationId: 1, candidateEmail: 1 });

export const OfferLetterModel = model<IOfferLetter>('OfferLetter', offerLetterSchema);
