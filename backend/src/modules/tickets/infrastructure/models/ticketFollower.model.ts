import { Schema, model, Document, Types } from 'mongoose';

export interface ITicketFollower extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  ticketId: Types.ObjectId;
  userId: Types.ObjectId;
  createdAt: Date;
}

const ticketFollowerSchema = new Schema<ITicketFollower>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    ticketId: { type: Schema.Types.ObjectId, ref: 'Ticket', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

ticketFollowerSchema.index({ organizationId: 1, ticketId: 1, userId: 1 }, { unique: true });

export const TicketFollowerModel = model<ITicketFollower>('TicketFollower', ticketFollowerSchema);
