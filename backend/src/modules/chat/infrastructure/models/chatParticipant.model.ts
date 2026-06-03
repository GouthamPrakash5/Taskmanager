import { Schema, model, Document, Types } from 'mongoose';

export interface IChatParticipant extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  roomId: Types.ObjectId;
  userId: Types.ObjectId;
  role: 'admin' | 'member';
  lastReadAt: Date | null;
  unreadCount: number;
  joinedAt: Date;
  leftAt: Date | null;
}

const chatParticipantSchema = new Schema<IChatParticipant>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    roomId: { type: Schema.Types.ObjectId, ref: 'ChatRoom', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, enum: ['admin', 'member'], default: 'member' },
    lastReadAt: { type: Date, default: null },
    unreadCount: { type: Number, default: 0 },
    joinedAt: { type: Date, default: Date.now },
    leftAt: { type: Date, default: null },
  },
  { timestamps: false },
);

chatParticipantSchema.index({ organizationId: 1, roomId: 1, userId: 1 }, { unique: true });
chatParticipantSchema.index({ organizationId: 1, userId: 1, leftAt: 1 });

export const ChatParticipantModel = model<IChatParticipant>('ChatParticipant', chatParticipantSchema);
