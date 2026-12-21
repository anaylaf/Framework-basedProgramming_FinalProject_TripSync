
import { Test, TestingModule } from '@nestjs/testing';
import { ItineraryController } from './itinerary.controller';
import { ItineraryService } from './itinerary.service';

describe('ItineraryController', () => {
  let controller: ItineraryController;

  const serviceMock = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  const request = {
    user: {
      userId: 'user-1',
      email: 'user@example.com',
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [ItineraryController],
      providers: [
        {
          provide: ItineraryService,
          useValue: serviceMock,
        },
      ],
    }).compile();

    controller = module.get<ItineraryController>(ItineraryController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should call create with user ID, trip ID, and DTO', async () => {
    const dto = {
      title: 'Visit Museum',
      location: 'Bali',
      startTime: '2027-01-02T09:00:00.000Z',
      endTime: '2027-01-02T11:00:00.000Z',
    };

    await controller.create(request as any, 'trip-1', dto);

    expect(serviceMock.create).toHaveBeenCalledWith(
      'user-1',
      'trip-1',
      dto,
    );
  });

  it('should call findAll with user ID and trip ID', async () => {
    await controller.findAll(request as any, 'trip-1');

    expect(serviceMock.findAll).toHaveBeenCalledWith('user-1', 'trip-1');
  });

  it('should call findOne with user ID, trip ID, and activity ID', async () => {
    await controller.findOne(request as any, 'trip-1', 'activity-1');

    expect(serviceMock.findOne).toHaveBeenCalledWith(
      'user-1',
      'trip-1',
      'activity-1',
    );
  });

  it('should call update with user ID, trip ID, activity ID, and DTO', async () => {
    const dto = { title: 'Updated Activity' };

    await controller.update(
      request as any,
      'trip-1',
      'activity-1',
      dto,
    );

    expect(serviceMock.update).toHaveBeenCalledWith(
      'user-1',
      'trip-1',
      'activity-1',
      dto,
    );
  });

  it('should call remove with user ID, trip ID, and activity ID', async () => {
    await controller.remove(request as any, 'trip-1', 'activity-1');

    expect(serviceMock.remove).toHaveBeenCalledWith(
      'user-1',
      'trip-1',
      'activity-1',
    );
  });
});
