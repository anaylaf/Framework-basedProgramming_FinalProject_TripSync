
import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationType } from '@prisma/client';

describe('NotificationsService', () => {
  let service: NotificationsService;

  const prismaMock = {
    notification: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      updateMany: jest.fn(),
      delete: jest.fn(),
      create: jest.fn(),
    },
  };

  const userId = 'user-1';
  const notificationId = 'notification-1';

  const notification = {
    id: notificationId,
    userId,
    title: 'New invitation',
    message: 'You have been invited to a trip',
    isRead: false,
    createdAt: new Date(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should return all notifications', async () => {
    prismaMock.notification.findMany.mockResolvedValue([notification]);

    const result = await service.findAll(userId);

    expect(result.notifications).toEqual([notification]);
    expect(prismaMock.notification.findMany).toHaveBeenCalledWith({
      where: { userId },
      orderBy: { createdAt: 'desc' },
    });
  });

  it('should return unread notifications and count', async () => {
    prismaMock.notification.findMany.mockResolvedValue([notification]);

    const result = await service.findUnread(userId);

    expect(result.notifications).toEqual([notification]);
    expect(result.unreadCount).toBe(1);
    expect(prismaMock.notification.findMany).toHaveBeenCalledWith({
      where: { userId, isRead: false },
      orderBy: { createdAt: 'desc' },
    });
  });

  it('should mark one notification as read', async () => {
    prismaMock.notification.findFirst.mockResolvedValue(notification);
    prismaMock.notification.update.mockResolvedValue({
      ...notification,
      isRead: true,
    });

    const result = await service.markAsRead(userId, notificationId);

    expect(result.notification.isRead).toBe(true);
  });

  it('should throw when notification to mark as read is not found', async () => {
    prismaMock.notification.findFirst.mockResolvedValue(null);

    await expect(service.markAsRead(userId, notificationId))
      .rejects.toThrow(NotFoundException);
  });

  it('should mark all notifications as read', async () => {
    prismaMock.notification.updateMany.mockResolvedValue({ count: 3 });

    const result = await service.markAllAsRead(userId);

    expect(result.updatedCount).toBe(3);
    expect(prismaMock.notification.updateMany).toHaveBeenCalledWith({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
  });

  it('should delete a notification', async () => {
    prismaMock.notification.findFirst.mockResolvedValue(notification);
    prismaMock.notification.delete.mockResolvedValue(notification);

    const result = await service.remove(userId, notificationId);

    expect(result.message).toBe('Notification deleted successfully');
    expect(prismaMock.notification.delete).toHaveBeenCalledWith({
      where: { id: notificationId },
    });
  });

  it('should throw when notification to delete is not found', async () => {
    prismaMock.notification.findFirst.mockResolvedValue(null);

    await expect(service.remove(userId, notificationId))
      .rejects.toThrow(NotFoundException);
  });

  it('should create a notification', async () => {
    prismaMock.notification.create.mockResolvedValue(notification);

    const result = await service.create(
      userId,
      NotificationType.TRIP_INVITATION,
      'New invitation',
      'You have been invited to a trip',
    );

    expect(result).toEqual(notification);
    expect(prismaMock.notification.create).toHaveBeenCalledWith({
      data: {
        userId,
        type: NotificationType.TRIP_INVITATION,
        title: 'New invitation',
        message: 'You have been invited to a trip',
      },
    });
  });
});
