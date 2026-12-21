
import { Test, TestingModule } from '@nestjs/testing';
import { TripsController } from './trips.controller';
import { TripsService } from './trips.service';

describe('TripsController', () => {
  let controller: TripsController;

  const tripsServiceMock = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [TripsController],
      providers: [
        {
          provide: TripsService,
          useValue: tripsServiceMock,
        },
      ],
    }).compile();

    controller = module.get<TripsController>(TripsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should call create with user ID and DTO', async () => {
    const request = { user: { userId: 'user-1' } };
    const dto = {
      title: 'Bali Holiday',
      destination: 'Bali',
      startDate: '2027-01-01',
      endDate: '2027-01-05',
    };

    await controller.create(request as any, dto);

    expect(tripsServiceMock.create).toHaveBeenCalledWith(
      'user-1',
      dto,
    );
  });

  it('should call findAll with user ID and query', async () => {
    const request = { user: { userId: 'user-1' } };
    const query = { page: '1', limit: '10' };

    await controller.findAll(request as any, query);

    expect(tripsServiceMock.findAll).toHaveBeenCalledWith(
      'user-1',
      query,
    );
  });

  it('should call findOne with user ID and trip ID', async () => {
    const request = { user: { userId: 'user-1' } };

    await controller.findOne(request as any, 'trip-1');

    expect(tripsServiceMock.findOne).toHaveBeenCalledWith(
      'user-1',
      'trip-1',
    );
  });

  it('should call update with user ID, trip ID, and DTO', async () => {
    const request = { user: { userId: 'user-1' } };
    const dto = { title: 'Updated Trip' };

    await controller.update(request as any, 'trip-1', dto);

    expect(tripsServiceMock.update).toHaveBeenCalledWith(
      'user-1',
      'trip-1',
      dto,
    );
  });

  it('should call remove with user ID and trip ID', async () => {
    const request = { user: { userId: 'user-1' } };

    await controller.remove(request as any, 'trip-1');

    expect(tripsServiceMock.remove).toHaveBeenCalledWith(
      'user-1',
      'trip-1',
    );
  });
});
