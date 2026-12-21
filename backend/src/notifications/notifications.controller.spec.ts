
import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

describe('NotificationsController', () => {
  let controller: NotificationsController;

  const serviceMock = {
    findAll: jest.fn(),
    findUnread: jest.fn(),
    markAllAsRead: jest.fn(),
    markAsRead: jest.fn(),
    remove: jest.fn(),
  };

  const request = {
    user: {
      userId: 'user-1',
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotificationsController],
      providers: [
        {
          provide: NotificationsService,
          useValue: serviceMock,
        },
      ],
    }).compile();

    controller = module.get<NotificationsController>(
      NotificationsController,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should call findAll with user ID', async () => {
    await controller.findAll(request as any);

    expect(serviceMock.findAll).toHaveBeenCalledWith('user-1');
  });

  it('should call findUnread with user ID', async () => {
    await controller.findUnread(request as any);

    expect(serviceMock.findUnread).toHaveBeenCalledWith('user-1');
  });

  it('should call markAllAsRead with user ID', async () => {
    await controller.markAllAsRead(request as any);

    expect(serviceMock.markAllAsRead).toHaveBeenCalledWith('user-1');
  });

  it('should call markAsRead with user ID and notification ID', async () => {
    await controller.markAsRead(request as any, 'notification-1');

    expect(serviceMock.markAsRead).toHaveBeenCalledWith(
      'user-1',
      'notification-1',
    );
  });

  it('should call remove with user ID and notification ID', async () => {
    await controller.remove(request as any, 'notification-1');

    expect(serviceMock.remove).toHaveBeenCalledWith(
      'user-1',
      'notification-1',
    );
  });
});
