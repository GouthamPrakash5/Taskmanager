import { NotificationModel, INotification } from '../models/notification.model';
import { NotificationChannel } from '@shared/constants/enums';

export interface CreateNotificationInput {
  organizationId: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  channels?: NotificationChannel[];
}

export class NotificationRepository {
  async create(data: CreateNotificationInput): Promise<INotification> {
    return NotificationModel.create({
      organizationId: data.organizationId,
      userId: data.userId,
      type: data.type,
      title: data.title,
      message: data.message,
      data: data.data ?? {},
      channels: data.channels ?? [NotificationChannel.IN_APP],
    });
  }

  async findByUser(
    userId: string,
    organizationId: string,
    page: number,
    limit: number,
    isRead?: boolean,
  ): Promise<{ items: INotification[]; total: number }> {
    const filter: Record<string, unknown> = { userId, organizationId };
    if (isRead !== undefined) filter.isRead = isRead;

    const skip = (page - 1) * limit;
    const [items, total] = await Promise.all([
      NotificationModel.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).exec(),
      NotificationModel.countDocuments(filter),
    ]);

    return { items, total };
  }

  async countUnread(userId: string, organizationId: string): Promise<number> {
    return NotificationModel.countDocuments({ userId, organizationId, isRead: false });
  }

  async findById(id: string, organizationId: string, userId: string): Promise<INotification | null> {
    return NotificationModel.findOne({ _id: id, organizationId, userId }).exec();
  }

  async markRead(id: string, organizationId: string, userId: string): Promise<INotification | null> {
    return NotificationModel.findOneAndUpdate(
      { _id: id, organizationId, userId },
      { isRead: true, readAt: new Date() },
      { new: true },
    ).exec();
  }

  async markAllRead(userId: string, organizationId: string): Promise<number> {
    const result = await NotificationModel.updateMany(
      { userId, organizationId, isRead: false },
      { isRead: true, readAt: new Date() },
    );
    return result.modifiedCount;
  }

  async delete(id: string, organizationId: string, userId: string): Promise<void> {
    await NotificationModel.deleteOne({ _id: id, organizationId, userId });
  }
}

export const notificationRepository = new NotificationRepository();
