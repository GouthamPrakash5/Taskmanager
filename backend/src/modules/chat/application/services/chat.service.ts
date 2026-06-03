import { Types } from 'mongoose';
import {
  chatRepository,
  buildDirectParticipantKey,
} from '@modules/chat/infrastructure/repositories/chat.repository';
import { projectRepository } from '@modules/projects/infrastructure/repositories/project.repository';
import { userRepository } from '@modules/users/infrastructure/repositories/user.repository';
import { teamRepository } from '@modules/organization/infrastructure/repositories/team.repository';
import { ticketRepository } from '@modules/tickets/infrastructure/repositories/ticket.repository';
import { accessControlService } from '@modules/rbac/application/services/accessControl.service';
import { AuthenticatedUser } from '@shared/types/common.types';
import { AuthorizationError, NotFoundError, ValidationError } from '@shared/errors/AppError';
import { ChatRoomType } from '@shared/constants/enums';
import { Permissions } from '@shared/constants/permissions';
import { emitToRoom } from '@infrastructure/socket/socketServer';
import { IChatRoom } from '@modules/chat/infrastructure/models/chatRoom.model';

export interface SendMessageInput {
  content: string;
  type?: 'text' | 'file' | 'system';
  replyToId?: string;
}

export class ChatService {
  private formatRoom(room: IChatRoom, unreadCount = 0) {
    return {
      id: room._id.toString(),
      type: room.type,
      name: room.name,
      referenceId: room.referenceId?.toString() ?? null,
      lastMessage: room.lastMessage,
      unreadCount,
      isActive: room.isActive,
      updatedAt: room.updatedAt,
    };
  }

  private async assertParticipant(roomId: string, organizationId: string, actor: AuthenticatedUser) {
    const participant = await chatRepository.findParticipant(roomId, actor.id, organizationId);
    if (!participant) throw new AuthorizationError();
    return participant;
  }

  async listRooms(organizationId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.CHAT_DIRECT)) {
      throw new AuthorizationError();
    }

    const rooms = await chatRepository.findRoomsForUser(actor.id, organizationId);
    const result = await Promise.all(
      rooms.map(async (room) => {
        const p = await chatRepository.findParticipant(room._id.toString(), actor.id, organizationId);
        return this.formatRoom(room, p?.unreadCount ?? 0);
      }),
    );

    return result;
  }

  async getRoom(id: string, organizationId: string, actor: AuthenticatedUser) {
    const room = await chatRepository.findRoomById(id, organizationId);
    if (!room) throw new NotFoundError('Chat room');

    await this.assertParticipant(id, organizationId, actor);
    const participants = await chatRepository.findParticipants(id, organizationId);
    const p = await chatRepository.findParticipant(id, actor.id, organizationId);

    return {
      ...this.formatRoom(room, p?.unreadCount ?? 0),
      participants: participants.map((part) => {
        const uid = part.userId as unknown;
        const userId =
          uid && typeof uid === 'object' && '_id' in (uid as object)
            ? (uid as { _id: { toString(): string } })._id.toString()
            : String(uid);
        return {
          userId,
          user: part.userId,
          role: part.role,
          unreadCount: part.unreadCount,
        };
      }),
    };
  }

  private async ensureParticipants(roomId: string, organizationId: string, userIds: string[], adminId?: string) {
    for (const userId of userIds) {
      const existing = await chatRepository.findParticipant(roomId, userId, organizationId);
      if (!existing) {
        await chatRepository.addParticipant({
          organizationId: organizationId as unknown as Types.ObjectId,
          roomId: roomId as unknown as Types.ObjectId,
          userId: userId as unknown as Types.ObjectId,
          role: userId === adminId ? 'admin' : 'member',
        });
      }
    }
  }

  async getOrCreateDirect(organizationId: string, targetUserId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.CHAT_DIRECT)) {
      throw new AuthorizationError();
    }

    if (targetUserId === actor.id) {
      throw new ValidationError('Invalid user', [{ field: 'targetUserId', message: 'Cannot DM yourself' }]);
    }

    const target = await userRepository.findById(targetUserId, organizationId);
    if (!target) throw new NotFoundError('User');

    const participantKey = buildDirectParticipantKey(actor.id, targetUserId);
    let room = await chatRepository.findDirectRoom(organizationId, participantKey);

    if (!room) {
      room = await chatRepository.createRoom({
        organizationId: organizationId as unknown as Types.ObjectId,
        type: ChatRoomType.DIRECT,
        name: `${target.firstName} ${target.lastName}`,
        participantKey,
        referenceId: null,
      });
      await this.ensureParticipants(room._id.toString(), organizationId, [actor.id, targetUserId]);
    }

    return this.getRoom(room._id.toString(), organizationId, actor);
  }

  async getOrCreateReferenceRoom(
    organizationId: string,
    type: ChatRoomType,
    referenceId: string,
    name: string,
    participantUserIds: string[],
    actor: AuthenticatedUser,
    permission: string,
  ) {
    if (!accessControlService.hasPermission(actor, permission)) {
      throw new AuthorizationError();
    }

    let room = await chatRepository.findRoomByReference(organizationId, type, referenceId);

    if (!room) {
      room = await chatRepository.createRoom({
        organizationId: organizationId as unknown as Types.ObjectId,
        type,
        name,
        referenceId: referenceId as unknown as Types.ObjectId,
        participantKey: null,
      });
      await this.ensureParticipants(room._id.toString(), organizationId, participantUserIds, actor.id);
    } else {
      await this.ensureParticipants(room._id.toString(), organizationId, participantUserIds);
    }

    return this.getRoom(room._id.toString(), organizationId, actor);
  }

  async getTeamRoom(teamId: string, organizationId: string, actor: AuthenticatedUser) {
    const team = await teamRepository.findById(teamId, organizationId);
    if (!team) throw new NotFoundError('Team');

    const memberIds = team.memberIds.map((m) => {
      const uid = m as unknown;
      if (uid && typeof uid === 'object' && '_id' in (uid as object)) {
        return (uid as { _id: { toString(): string } })._id.toString();
      }
      return String(uid);
    });
    if (!memberIds.includes(actor.id)) throw new AuthorizationError();

    return this.getOrCreateReferenceRoom(
      organizationId,
      ChatRoomType.TEAM,
      teamId,
      team.name,
      memberIds,
      actor,
      Permissions.CHAT_TEAM,
    );
  }

  async getProjectRoom(projectId: string, organizationId: string, actor: AuthenticatedUser) {
    const project = await projectRepository.findById(projectId, organizationId);
    if (!project) throw new NotFoundError('Project');

    const isMember = await projectRepository.isMember(projectId, actor.id, organizationId);
    if (!isMember && !accessControlService.hasPermission(actor, Permissions.PROJECTS_READ_ALL)) {
      throw new AuthorizationError();
    }

    const members = await projectRepository.findMembers(projectId, organizationId);
    const memberIds = members.map((m) => {
      const uid = m.userId as unknown;
      if (uid && typeof uid === 'object' && '_id' in (uid as object)) {
        return (uid as { _id: { toString(): string } })._id.toString();
      }
      return String(uid);
    });

    return this.getOrCreateReferenceRoom(
      organizationId,
      ChatRoomType.PROJECT,
      projectId,
      project.name,
      memberIds,
      actor,
      Permissions.CHAT_PROJECT,
    );
  }

  async getTicketRoom(ticketId: string, organizationId: string, actor: AuthenticatedUser) {
    const ticket = await ticketRepository.findById(ticketId, organizationId);
    if (!ticket) throw new NotFoundError('Ticket');

    const reporterId =
      typeof ticket.reporterId === 'string'
        ? ticket.reporterId
        : ticket.reporterId && typeof ticket.reporterId === 'object' && '_id' in ticket.reporterId
          ? (ticket.reporterId as { _id: { toString(): string } })._id.toString()
          : String(ticket.reporterId);
    const assigneeId = ticket.assigneeId
      ? typeof ticket.assigneeId === 'string'
        ? ticket.assigneeId
        : typeof ticket.assigneeId === 'object' && '_id' in ticket.assigneeId
          ? (ticket.assigneeId as { _id: { toString(): string } })._id.toString()
          : String(ticket.assigneeId)
      : null;

    const participantIds = new Set<string>();
    participantIds.add(reporterId);
    if (assigneeId) participantIds.add(assigneeId);
    participantIds.add(actor.id);

    return this.getOrCreateReferenceRoom(
      organizationId,
      ChatRoomType.TICKET,
      ticketId,
      `Ticket ${ticket.ticketNumber}`,
      [...participantIds],
      actor,
      Permissions.CHAT_TICKET,
    );
  }

  async listMessages(roomId: string, organizationId: string, actor: AuthenticatedUser, limit: number, cursor?: string) {
    await this.assertParticipant(roomId, organizationId, actor);

    const messages = await chatRepository.findMessages(roomId, organizationId, limit, cursor);
    return messages.reverse().map((m) => ({
      id: m._id.toString(),
      roomId: m.roomId.toString(),
      senderId: m.senderId.toString(),
      senderName: m.senderName,
      content: m.content,
      type: m.type,
      replyToId: m.replyToId?.toString() ?? null,
      isEdited: m.isEdited,
      createdAt: m.createdAt,
    }));
  }

  async sendMessage(roomId: string, organizationId: string, input: SendMessageInput, actor: AuthenticatedUser) {
    const room = await chatRepository.findRoomById(roomId, organizationId);
    if (!room) throw new NotFoundError('Chat room');

    await this.assertParticipant(roomId, organizationId, actor);

    const message = await chatRepository.createMessage({
      organizationId: organizationId as unknown as Types.ObjectId,
      roomId: roomId as unknown as Types.ObjectId,
      senderId: actor.id as unknown as Types.ObjectId,
      senderName: `${actor.firstName} ${actor.lastName}`,
      content: input.content,
      type: input.type ?? 'text',
      replyToId: (input.replyToId ?? null) as unknown as Types.ObjectId | null,
    });

    await chatRepository.updateRoomLastMessage(roomId, organizationId, input.content, message.senderId);
    await chatRepository.incrementUnread(roomId, organizationId, actor.id);

    const payload = {
      id: message._id.toString(),
      roomId,
      senderId: actor.id,
      senderName: message.senderName,
      content: message.content,
      type: message.type,
      createdAt: message.createdAt,
    };

    emitToRoom(roomId, 'chat:message:new', payload);

    return payload;
  }

  async markRead(messageId: string, organizationId: string, actor: AuthenticatedUser) {
    const message = await chatRepository.findMessageById(messageId, organizationId);
    if (!message) throw new NotFoundError('Message');

    await this.assertParticipant(message.roomId.toString(), organizationId, actor);
    await chatRepository.resetUnread(message.roomId.toString(), actor.id, organizationId);

    return { messageId, read: true };
  }

  async search(organizationId: string, query: string, actor: AuthenticatedUser, limit: number) {
    if (!accessControlService.hasPermission(actor, Permissions.CHAT_DIRECT)) {
      throw new AuthorizationError();
    }

    const messages = await chatRepository.searchMessages(organizationId, actor.id, query, limit);
    return messages.map((m) => ({
      id: m._id.toString(),
      roomId: m.roomId.toString(),
      content: m.content,
      senderName: m.senderName,
      createdAt: m.createdAt,
    }));
  }

  getUploadUrl(organizationId: string, actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.CHAT_DIRECT)) {
      throw new AuthorizationError();
    }

    const fileKey = `chat/${organizationId}/${actor.id}/${Date.now()}`;
    return {
      uploadUrl: `https://storage.example.com/upload?key=${fileKey}`,
      fileKey,
      expiresIn: 3600,
    };
  }
}

export const chatService = new ChatService();
