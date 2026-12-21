
import { Test, TestingModule } from '@nestjs/testing';
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import { TripsService } from './trips.service';
import { PrismaService } from '../prisma/prisma.service';

describe('TripsService', () => {
  let service: TripsService;

  const prismaMock = {
    trip: {
      findMany: jest.fn(),
      count: jest.fn(),
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TripsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<TripsService>(TripsService);
  });

  describe('findAll', () => {
    it('should retrieve trips with pagination', async () => {
      const trips = [{ id: 'trip-1', title: 'Bali Holiday' }];

      prismaMock.trip.findMany.mockResolvedValue(trips);
      prismaMock.trip.count.mockResolvedValue(1);

      prismaMock.$transaction.mockImplementation(
        (operations: Promise<unknown>[]) => Promise.all(operations),
      );

      const result = await service.findAll('user-1', {
        page: '1',
        limit: '10',
      });

      expect(result.trips).toEqual(trips);
      expect(result.pagination).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      });
    });

    it('should reject an invalid page', async () => {
      await expect(
        service.findAll('user-1', { page: '0' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject an invalid limit', async () => {
      await expect(
        service.findAll('user-1', { limit: '101' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject an invalid sorting field', async () => {
      await expect(
        service.findAll('user-1', { sortBy: 'invalidField' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject an invalid sort order', async () => {
      await expect(
        service.findAll('user-1', { order: 'random' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject an invalid dateFrom value', async () => {
      await expect(
        service.findAll('user-1', { dateFrom: 'not-a-date' }),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject dateTo earlier than dateFrom', async () => {
      await expect(
        service.findAll('user-1', {
          dateFrom: '2027-01-15',
          dateTo: '2027-01-10',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('findOne', () => {
    it('should retrieve a trip belonging to the user', async () => {
      const trip = {
        id: 'trip-1',
        title: 'Bali Holiday',
        ownerId: 'user-1',
      };

      prismaMock.trip.findFirst.mockResolvedValue(trip);

      const result = await service.findOne('user-1', 'trip-1');

      expect(result.trip).toEqual(trip);
      expect(prismaMock.trip.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            id: 'trip-1',
            members: { some: { userId: 'user-1' } },
          },
        }),
      );
    });

    it('should throw when trip is not found or inaccessible', async () => {
      prismaMock.trip.findFirst.mockResolvedValue(null);

      await expect(
        service.findOne('user-1', 'trip-1'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    const existingTrip = {
      id: 'trip-1',
      ownerId: 'user-1',
      startDate: new Date('2027-01-10'),
      endDate: new Date('2027-01-15'),
    };

    it('should update a trip successfully by its owner', async () => {
      prismaMock.trip.findUnique.mockResolvedValue(existingTrip);

      const updatedTrip = {
        ...existingTrip,
        title: 'Updated Bali Holiday',
      };

      prismaMock.trip.update.mockResolvedValue(updatedTrip);

      const result = await service.update('user-1', 'trip-1', {
        title: 'Updated Bali Holiday',
      });

      expect(result.trip).toEqual(updatedTrip);
      expect(prismaMock.trip.update).toHaveBeenCalled();
    });

    it('should throw when trip does not exist', async () => {
      prismaMock.trip.findUnique.mockResolvedValue(null);

      await expect(
        service.update('user-1', 'trip-1', { title: 'Updated' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject updates from a non-owner', async () => {
      prismaMock.trip.findUnique.mockResolvedValue({
        ...existingTrip,
        ownerId: 'another-user',
      });

      await expect(
        service.update('user-1', 'trip-1', { title: 'Updated' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject an end date earlier than the start date', async () => {
      prismaMock.trip.findUnique.mockResolvedValue(existingTrip);

      await expect(
        service.update('user-1', 'trip-1', {
          startDate: '2027-01-20',
        }),
      ).rejects.toThrow(BadRequestException);
    });
  });

  describe('remove', () => {
    it('should delete a trip successfully by its owner', async () => {
      prismaMock.trip.findUnique.mockResolvedValue({
        id: 'trip-1',
        ownerId: 'user-1',
      });

      prismaMock.trip.delete.mockResolvedValue({ id: 'trip-1' });

      const result = await service.remove('user-1', 'trip-1');

      expect(result).toEqual({
        message: 'Trip deleted successfully',
      });

      expect(prismaMock.trip.delete).toHaveBeenCalledWith({
        where: { id: 'trip-1' },
      });
    });

    it('should throw when trip does not exist', async () => {
      prismaMock.trip.findUnique.mockResolvedValue(null);

      await expect(
        service.remove('user-1', 'trip-1'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject deletion by a non-owner', async () => {
      prismaMock.trip.findUnique.mockResolvedValue({
        id: 'trip-1',
        ownerId: 'another-user',
      });

      await expect(
        service.remove('user-1', 'trip-1'),
      ).rejects.toThrow(ForbiddenException);

      expect(prismaMock.trip.delete).not.toHaveBeenCalled();
    });
  });
});
