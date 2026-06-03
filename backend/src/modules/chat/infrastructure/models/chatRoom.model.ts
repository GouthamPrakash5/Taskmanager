import { Schema, model, Document, Types } from 'mongoose';
import { ChatRoomType } from '@shared/constants/enums';

export interface IChatRoomLastMessage {
  content: string;
  senderId: Types.ObjectId;
  sentAt: Date;
}

export interface IChatRoom extends Document {
  _id: Types.ObjectId;
  organizationId: Types.ObjectId;
  type: ChatRoomType;
  name: string;
  referenceId: Types.ObjectId | null;
  participantKey: string | null;
  lastMessage: IChatRoomLastMessage | null;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const chatRoomSchema = new Schema<IChatRoom>(
  {
    organizationId: { type: Schema.Types.ObjectId, ref: 'Organization', required: true, index: true },
    type: { type: String, enum: Object.values(ChatRoomType), required: true },
    name: { type: String, default: '' },
    referenceId: { type: Schema.Types.ObjectId, default: null },
    participantKey: { type: String, default: null, index: true },
    lastMessage: {
      content: { type: String },
      senderId: { type: Schema.Types.ObjectId, ref: 'User' },
      sentAt: { type: Date },
    },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true },
);

chatRoomSchema.index({ organizationId: 1, type: 1, referenceId: 1 });
chatRoomSchema.index(
  { organizationId: 1, type: 1, participantKey: 1 },
  { unique: true, partialFilterExpression: { type: 'direct', participantKey: { $type: 'string' } } },
);

export const ChatRoomModel = model<IChatRoom>('ChatRoom', chatRoomSchema);
