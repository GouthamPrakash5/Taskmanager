import { Schema, model, Document, Types } from 'mongoose';
import { softDeletePlugin } from '@infrastructure/database/plugins/softDelete.plugin';

export interface ITicketComment extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  ticketId: Types.ObjectId;
  authorId: Types.ObjectId;
  content: string;
  isInternal: boolean;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const ticketCommentSchema = new Schema<ITicketComment>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    ticketId: { type: Schema.Types.ObjectId, ref: 'Ticket', required: true, index: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content: { type: String, required: true },
    isInternal: { type: Boolean, default: false },
  },
  { timestamps: true },
);

ticketCommentSchema.plugin(softDeletePlugin);
ticketCommentSchema.index({ organizationId: 1, ticketId: 1, createdAt: -1 });

export const TicketCommentModel = model<ITicketComment>('TicketComment', ticketCommentSchema);
