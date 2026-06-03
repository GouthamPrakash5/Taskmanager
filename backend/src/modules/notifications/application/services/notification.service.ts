import { notificationRepository, CreateNotificationInput } from '@modules/notifications/infrastructure/repositories/notification.repository';
import { userRepository } from '@modules/users/infrastructure/repositories/user.repository';
import { INotification } from '@modules/notifications/infrastructure/models/notification.model';
import { accessControlService } from '@modules/rbac/application/services/accessControl.service';
import { AuthenticatedUser } from '@shared/types/common.types';
import { AuthorizationError, NotFoundError } from '@shared/errors/AppError';
import { Permissions } from '@shared/constants/permissions';
import { buildPaginationMeta } from '@shared/utils/pagination';
import { NotificationChannel } from '@shared/constants/enums';

export class NotificationService {
  private format(n: INotification) {
    return {
      id: n._id.toString(),
      type: n.type,
      title: n.title,
      message: n.message,
      data: n.data,
      channels: n.channels,
      isRead: n.isRead,
      readAt: n.readAt,
      createdAt: n.createdAt,
    };
  }

  private assertRead(actor: AuthenticatedUser) {
    if (!accessControlService.hasPermission(actor, Permissions.NOTIFICATIONS_READ)) {
      throw new AuthorizationError();
    }
  }

  async create(input: CreateNotificationInput): Promise<INotification> {
    return notificationRepository.create(input);
  }

  async notifyUser(input: CreateNotificationInput): Promise<INotification | null> {
    const user = await userRepository.findById(input.userId, input.organizationId);
    if (!user || !user.preferences?.notifications?.inApp) return null;
    return this.create(input);
  }

  async list(organizationId: string, actor: AuthenticatedUser, page: number, limit: number, isRead?: boolean) {
    this.assertRead(actor);

    const { items, total } = await notificationRepository.findByUser(actor.id, organizationId, page, limit, isRead);
    return { notifications: items.map((n) => this.format(n)), meta: buildPaginationMeta(total, page, limit) };
  }

  async unreadCount(organizationId: string, actor: AuthenticatedUser) {
    this.assertRead(actor);
    const count = await notificationRepository.countUnread(actor.id, organizationId);
    return { count };
  }

  async markRead(id: string, organizationId: string, actor: AuthenticatedUser) {
    this.assertRead(actor);

    const updated = await notificationRepository.markRead(id, organizationId, actor.id);
    if (!updated) throw new NotFoundError('Notification');
    return this.format(updated);
  }

  async markAllRead(organizationId: string, actor: AuthenticatedUser) {
    this.assertRead(actor);
    const count = await notificationRepository.markAllRead(actor.id, organizationId);
    return { marked: count };
  }

  async dismiss(id: string, organizationId: string, actor: AuthenticatedUser) {
    this.assertRead(actor);

    const notification = await notificationRepository.findById(id, organizationId, actor.id);
    if (!notification) throw new NotFoundError('Notification');

    await notificationRepository.delete(id, organizationId, actor.id);
  }

  async getPreferences(organizationId: string, actor: AuthenticatedUser) {
    this.assertRead(actor);

    const user = await userRepository.findById(actor.id, organizationId);
    if (!user) throw new NotFoundError('User');

    return user.preferences?.notifications ?? { email: true, inApp: true };
  }

  async updatePreferences(
    organizationId: string,
    actor: AuthenticatedUser,
    prefs: { email?: boolean; inApp?: boolean },
  ) {
    this.assertRead(actor);

    const user = await userRepository.findById(actor.id, organizationId);
    if (!user) throw new NotFoundError('User');

    const updated = await userRepository.updateById(actor.id, organizationId, {
      preferences: {
        ...user.preferences,
        notifications: {
          email: prefs.email ?? user.preferences?.notifications?.email ?? true,
          inApp: prefs.inApp ?? user.preferences?.notifications?.inApp ?? true,
        },
      },
    });

    return updated!.preferences.notifications;
  }
}

export const notificationService = new NotificationService();
