import { Types } from 'mongoose';
import { ChatRoomModel, IChatRoom } from '../models/chatRoom.model';
import { ChatParticipantModel, IChatParticipant } from '../models/chatParticipant.model';
import { ChatMessageModel, IChatMessage } from '../models/chatMessage.model';
import { ChatRoomType } from '@shared/constants/enums';

export function buildDirectParticipantKey(userIdA: string, userIdB: string): string {
  return [userIdA, userIdB].sort().join(':');
}

export class ChatRepository {
  async createRoom(data: Partial<IChatRoom>): Promise<IChatRoom> {
    return ChatRoomModel.create(data);
  }

  async findRoomById(id: string, organizationId: string): Promise<IChatRoom | null> {
    return ChatRoomModel.findOne({ _id: id, organizationId }).exec();
  }

  async findDirectRoom(organizationId: string, participantKey: string): Promise<IChatRoom | null> {
    return ChatRoomModel.findOne({ organizationId, type: ChatRoomType.DIRECT, participantKey }).exec();
  }

  async findRoomByReference(organizationId: string, type: ChatRoomType, referenceId: string): Promise<IChatRoom | null> {
    return ChatRoomModel.findOne({ organizationId, type, referenceId }).exec();
  }

  async findRoomsForUser(userId: string, organizationId: string): Promise<IChatRoom[]> {
    const memberships = await ChatParticipantModel.find({ userId, organizationId, leftAt: null }).select('roomId').exec();
    const roomIds = memberships.map((m) => m.roomId);
    return ChatRoomModel.find({ _id: { $in: roomIds } }).sort({ updatedAt: -1 }).exec();
  }

  async addParticipant(data: Partial<IChatParticipant>): Promise<IChatParticipant> {
    return ChatParticipantModel.create(data);
  }

  async findParticipant(roomId: string, userId: string, organizationId: string): Promise<IChatParticipant | null> {
    return ChatParticipantModel.findOne({ roomId, userId, organizationId, leftAt: null }).exec();
  }

  async findParticipants(roomId: string, organizationId: string): Promise<IChatParticipant[]> {
    return ChatParticipantModel.find({ roomId, organizationId, leftAt: null })
      .populate('userId', 'firstName lastName email avatar')
      .exec();
  }

  async incrementUnread(roomId: string, organizationId: string, excludeUserId: string): Promise<void> {
    await ChatParticipantModel.updateMany(
      { roomId, organizationId, userId: { $ne: excludeUserId }, leftAt: null },
      { $inc: { unreadCount: 1 } },
    );
  }

  async resetUnread(roomId: string, userId: string, organizationId: string): Promise<void> {
    await ChatParticipantModel.updateOne(
      { roomId, userId, organizationId },
      { unreadCount: 0, lastReadAt: new Date() },
    );
  }

  async createMessage(data: Partial<IChatMessage>): Promise<IChatMessage> {
    return ChatMessageModel.create(data);
  }

  async findMessages(
    roomId: string,
    organizationId: string,
    limit: number,
    cursor?: string,
  ): Promise<IChatMessage[]> {
    const filter: Record<string, unknown> = { roomId, organizationId };
    if (cursor) filter._id = { $lt: cursor };

    return ChatMessageModel.find(filter).sort({ _id: -1 }).limit(limit).exec();
  }

  async findMessageById(id: string, organizationId: string): Promise<IChatMessage | null> {
    return ChatMessageModel.findOne({ _id: id, organizationId }).exec();
  }

  async updateRoomLastMessage(roomId: string, organizationId: string, content: string, senderId: Types.ObjectId): Promise<void> {
    await ChatRoomModel.updateOne(
      { _id: roomId, organizationId },
      { lastMessage: { content, senderId, sentAt: new Date() }, updatedAt: new Date() },
    );
  }

  async searchMessages(organizationId: string, userId: string, query: string, limit: number): Promise<IChatMessage[]> {
    const memberships = await ChatParticipantModel.find({ userId, organizationId, leftAt: null }).select('roomId');
    const roomIds = memberships.map((m) => m.roomId);

    return ChatMessageModel.find({
      organizationId,
      roomId: { $in: roomIds },
      content: { $regex: query, $options: 'i' },
    })
      .sort({ createdAt: -1 })
      .limit(limit)
      .exec();
  }
}

export const chatRepository = new ChatRepository();
