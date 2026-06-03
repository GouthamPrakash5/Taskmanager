import { Schema, model, Document, Types } from 'mongoose';
import { softDeletePlugin } from '@infrastructure/database/plugins/softDelete.plugin';
import { DocumentType } from '@shared/constants/enums';

export interface IEmployeeDocument extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  userId: Types.ObjectId;
  name: string;
  type: DocumentType;
  s3Key: string;
  mimeType: string;
  size: number;
  isArchived: boolean;
  uploadedBy: Types.ObjectId;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const documentSchema = new Schema<IEmployeeDocument>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: Object.values(DocumentType), default: DocumentType.OTHER },
    s3Key: { type: String, required: true },
    mimeType: { type: String, default: 'application/octet-stream' },
    size: { type: Number, default: 0, min: 0 },
    isArchived: { type: Boolean, default: false, index: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

documentSchema.plugin(softDeletePlugin);
documentSchema.index({ organizationId: 1, userId: 1, isArchived: 1 });
documentSchema.index({ organizationId: 1, userId: 1, type: 1 });

export const EmployeeDocumentModel = model<IEmployeeDocument>('EmployeeDocument', documentSchema);
