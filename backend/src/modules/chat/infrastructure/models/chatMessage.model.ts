import { Schema, model, Document, Types } from 'mongoose';
import { softDeletePlugin } from '@infrastructure/database/plugins/softDelete.plugin';

export interface IChatMessage extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  roomId: Types.ObjectId;
  senderId: Types.ObjectId;
  senderName: string;
  content: string;
  type: 'text' | 'file' | 'system';
  attachments: { name: string; s3Key: string; mimeType: string; size: number }[];
  readBy: { userId: Types.ObjectId; readAt: Date }[];
  replyToId: Types.ObjectId | null;
  isEdited: boolean;
  deletedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const chatMessageSchema = new Schema<IChatMessage>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    roomId: { type: Schema.Types.ObjectId, ref: 'ChatRoom', required: true, index: true },
    senderId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    senderName: { type: String, required: true },
    content: { type: String, required: true },
    type: { type: String, enum: ['text', 'file', 'system'], default: 'text' },
    attachments: [{ name: String, s3Key: String, mimeType: String, size: Number }],
    readBy: [{ userId: { type: Schema.Types.ObjectId, ref: 'User' }, readAt: Date }],
    replyToId: { type: Schema.Types.ObjectId, ref: 'ChatMessage', default: null },
    isEdited: { type: Boolean, default: false },
  },
  { timestamps: true },
);

chatMessageSchema.plugin(softDeletePlugin);
chatMessageSchema.index({ organizationId: 1, roomId: 1, createdAt: -1 });

export const ChatMessageModel = model<IChatMessage>('ChatMessage', chatMessageSchema);
