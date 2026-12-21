
import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ItineraryService } from './itinerary.service';
import { PrismaService } from '../prisma/prisma.service';

describe('ItineraryService', () => {
  let service: ItineraryService;

  const prismaMock = {
    tripMember: {
      findFirst: jest.fn(),
    },
    trip: {
      findUnique: jest.fn(),
    },
    itineraryActivity: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  const tripId = 'trip-1';
  const userId = 'user-1';
  const activityId = 'activity-1';

  const trip = {
    id: tripId,
    startDate: new Date('2027-01-01T00:00:00.000Z'),
    endDate: new Date('2027-01-10T23:59:59.000Z'),
  };

  const activity = {
    id: activityId,
    tripId,
    title: 'Visit Museum',
    location: 'Bali',
    description: 'Explore the museum',
    startAt: new Date('2027-01-02T09:00:00.000Z'),
    endAt: new Date('2027-01-02T11:00:00.000Z'),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ItineraryService,
        {
          provide: PrismaService,
          useValue: prismaMock,
        },
      ],
    }).compile();

    service = module.get<ItineraryService>(ItineraryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const dto = {
      title: 'Visit Museum',
      location: 'Bali',
      description: 'Explore the museum',
      startTime: '2027-01-02T09:00:00.000Z',
      endTime: '2027-01-02T11:00:00.000Z',
    };

    it('should create an activity for a trip member', async () => {
      prismaMock.tripMember.findFirst.mockResolvedValue({ id: 'member-1' });
      prismaMock.trip.findUnique.mockResolvedValue(trip);
      prismaMock.itineraryActivity.create.mockResolvedValue(activity);

      const result = await service.create(userId, tripId, dto);

      expect(result.message).toBe('Activity created successfully');
      expect(result.activity).toEqual(activity);
      expect(prismaMock.itineraryActivity.create).toHaveBeenCalled();
    });

    it('should reject a non-member', async () => {
      prismaMock.tripMember.findFirst.mockResolvedValue(null);

      await expect(service.create(userId, tripId, dto))
        .rejects.toThrow(ForbiddenException);
    });

    it('should reject an end time before start time', async () => {
      prismaMock.tripMember.findFirst.mockResolvedValue({ id: 'member-1' });

      await expect(
        service.create(userId, tripId, {
          ...dto,
          endTime: '2027-01-02T08:00:00.000Z',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject when the trip does not exist', async () => {
      prismaMock.tripMember.findFirst.mockResolvedValue({ id: 'member-1' });
      prismaMock.trip.findUnique.mockResolvedValue(null);

      await expect(service.create(userId, tripId, dto))
        .rejects.toThrow(NotFoundException);
    });

    it('should reject an activity outside the trip date range', async () => {
      prismaMock.tripMember.findFirst.mockResolvedValue({ id: 'member-1' });
      prismaMock.trip.findUnique.mockResolvedValue(trip);

      await expect(
        service.create(userId, tripId, {
          ...dto,
          startTime: '2027-01-15T09:00:00.000Z',
          endTime: '2027-01-15T11:00:00.000Z',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('findAll', () => {
    it('should return all activities in a trip', async () => {
      prismaMock.tripMember.findFirst.mockResolvedValue({ id: 'member-1' });
      prismaMock.itineraryActivity.findMany.mockResolvedValue([activity]);

      const result = await service.findAll(userId, tripId);

      expect(result.activities).toEqual([activity]);
      expect(prismaMock.itineraryActivity.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { tripId },
          orderBy: { startAt: 'asc' },
        }),
      );
    });

    it('should reject a non-member', async () => {
      prismaMock.tripMember.findFirst.mockResolvedValue(null);

      await expect(service.findAll(userId, tripId))
        .rejects.toThrow(ForbiddenException);
    });
  });

  describe('findOne', () => {
    it('should return an activity', async () => {
      prismaMock.tripMember.findFirst.mockResolvedValue({ id: 'member-1' });
      prismaMock.itineraryActivity.findFirst.mockResolvedValue(activity);

      const result = await service.findOne(userId, tripId, activityId);

      expect(result.activity).toEqual(activity);
    });

    it('should throw when activity is not found', async () => {
      prismaMock.tripMember.findFirst.mockResolvedValue({ id: 'member-1' });
      prismaMock.itineraryActivity.findFirst.mockResolvedValue(null);

      await expect(service.findOne(userId, tripId, activityId))
        .rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update an activity', async () => {
      prismaMock.tripMember.findFirst.mockResolvedValue({ id: 'member-1' });
      prismaMock.itineraryActivity.findFirst.mockResolvedValue(activity);
      prismaMock.trip.findUnique.mockResolvedValue(trip);
      prismaMock.itineraryActivity.update.mockResolvedValue({
        ...activity,
        title: 'Updated Activity',
      });

      const result = await service.update(userId, tripId, activityId, {
        title: 'Updated Activity',
      });

      expect(result.activity.title).toBe('Updated Activity');
    });

    it('should throw when activity is not found', async () => {
      prismaMock.tripMember.findFirst.mockResolvedValue({ id: 'member-1' });
      prismaMock.itineraryActivity.findFirst.mockResolvedValue(null);

      await expect(
        service.update(userId, tripId, activityId, { title: 'Updated' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject an invalid time range', async () => {
      prismaMock.tripMember.findFirst.mockResolvedValue({ id: 'member-1' });
      prismaMock.itineraryActivity.findFirst.mockResolvedValue(activity);

      await expect(
        service.update(userId, tripId, activityId, {
          endTime: '2027-01-02T08:00:00.000Z',
        }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject an updated activity outside the trip date range', async () => {
      prismaMock.tripMember.findFirst.mockResolvedValue({ id: 'member-1' });
      prismaMock.itineraryActivity.findFirst.mockResolvedValue(activity);
      prismaMock.trip.findUnique.mockResolvedValue(trip);

      await expect(
        service.update(userId, tripId, activityId, {
          startTime: '2027-01-15T09:00:00.000Z',
          endTime: '2027-01-15T11:00:00.000Z',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('remove', () => {
    it('should delete an activity', async () => {
      prismaMock.tripMember.findFirst.mockResolvedValue({ id: 'member-1' });
      prismaMock.itineraryActivity.findFirst.mockResolvedValue(activity);
      prismaMock.itineraryActivity.delete.mockResolvedValue(activity);

      const result = await service.remove(userId, tripId, activityId);

      expect(result.message).toBe('Activity deleted successfully');
      expect(prismaMock.itineraryActivity.delete).toHaveBeenCalledWith({
        where: { id: activityId },
      });
    });

    it('should throw when activity is not found', async () => {
      prismaMock.tripMember.findFirst.mockResolvedValue({ id: 'member-1' });
      prismaMock.itineraryActivity.findFirst.mockResolvedValue(null);

      await expect(service.remove(userId, tripId, activityId))
        .rejects.toThrow(NotFoundException);
    });
  });
});
