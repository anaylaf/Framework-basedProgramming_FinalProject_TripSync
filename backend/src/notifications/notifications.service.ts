
import {
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationType } from '@prisma/client';

@Injectable()
export class NotificationsService {
  constructor(private readonly prisma: PrismaService) {}

  // Get all notifications belonging to the user
  async findAll(userId: string) {
    const notifications = await this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });

    return {
      message: 'Notifications retrieved successfully',
      notifications,
    };
  }

  // Get unread notifications
  async findUnread(userId: string) {
    const notifications = await this.prisma.notification.findMany({
      where: {
        userId,
        isRead: false,
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      message: 'Unread notifications retrieved successfully',
      notifications,
      unreadCount: notifications.length,
    };
  }

  // Mark one notification as read
  async markAsRead(userId: string, notificationId: string) {
    const notification = await this.prisma.notification.findFirst({
      where: {
        id: notificationId,
        userId,
      },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    const updatedNotification =
      await this.prisma.notification.update({
        where: { id: notificationId },
        data: { isRead: true },
      });

    return {
      message: 'Notification marked as read',
      notification: updatedNotification,
    };
  }

  // Mark all notifications as read
  async markAllAsRead(userId: string) {
    const result = await this.prisma.notification.updateMany({
      where: {
        userId,
        isRead: false,
      },
      data: {
        isRead: true,
      },
    });

    return {
      message: 'All notifications marked as read',
      updatedCount: result.count,
    };
  }

  // Delete a notification
  async remove(userId: string, notificationId: string) {
    const notification = await this.prisma.notification.findFirst({
      where: {
        id: notificationId,
        userId,
      },
    });

    if (!notification) {
      throw new NotFoundException('Notification not found');
    }

    await this.prisma.notification.delete({
      where: { id: notificationId },
    });

    return {
      message: 'Notification deleted successfully',
    };
  }


// Create a notification for a user
async create(
  userId: string,
  type: NotificationType,
  title: string,
  message: string,
) {
  return this.prisma.notification.create({
    data: {
      userId,
      type,
      title,
      message,
    },
  });
}

}
