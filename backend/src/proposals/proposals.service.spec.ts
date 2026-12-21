
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ProposalsService } from './proposals.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('ProposalsService', () => {
  let service: ProposalsService;

  const prisma = {
    tripMember: {
      findFirst: jest.fn(),
    },
    activityProposal: {
      create: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    trip: {
      findUnique: jest.fn(),
    },
    vote: {
      upsert: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const notificationsService = {
    create: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProposalsService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationsService, useValue: notificationsService },
      ],
    }).compile();

    service = module.get<ProposalsService>(ProposalsService);
  });

  describe('create', () => {
    const dto = {
      title: 'Visit Gili Trawangan',
      description: 'Explore the island',
      location: 'Gili Trawangan',
    };

    it('should create a proposal and notify the trip owner', async () => {
      prisma.tripMember.findFirst.mockResolvedValue({
        role: 'MEMBER',
      });

      const proposal = {
        id: 'proposal-1',
        title: dto.title,
        createdBy: { id: 'user-1', name: 'Nayla' },
      };

      prisma.activityProposal.create.mockResolvedValue(proposal);
      prisma.trip.findUnique.mockResolvedValue({
        ownerId: 'owner-1',
        title: 'Lombok Trip',
      });
      notificationsService.create.mockResolvedValue({});

      const result = await service.create('user-1', 'trip-1', dto as any);

      expect(prisma.activityProposal.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: {
            tripId: 'trip-1',
            createdById: 'user-1',
            title: dto.title,
            description: dto.description,
            location: dto.location,
          },
        }),
      );
      expect(notificationsService.create).toHaveBeenCalled();
      expect(result).toEqual({
        message: 'Proposal created successfully',
        proposal,
      });
    });

    it('should not notify when the proposal creator is the owner', async () => {
      prisma.tripMember.findFirst.mockResolvedValue({ role: 'OWNER' });
      prisma.activityProposal.create.mockResolvedValue({
        title: dto.title,
        createdBy: { name: 'Nayla' },
      });
      prisma.trip.findUnique.mockResolvedValue({
        ownerId: 'user-1',
        title: 'Lombok Trip',
      });

      await service.create('user-1', 'trip-1', dto as any);

      expect(notificationsService.create).not.toHaveBeenCalled();
    });

    it('should reject a user who is not a trip member', async () => {
      prisma.tripMember.findFirst.mockResolvedValue(null);

      await expect(
        service.create('user-1', 'trip-1', dto as any),
      ).rejects.toThrow(ForbiddenException);

      expect(prisma.activityProposal.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    beforeEach(() => {
      prisma.tripMember.findFirst.mockResolvedValue({ role: 'MEMBER' });
      prisma.activityProposal.findMany.mockResolvedValue([
        { id: 'proposal-1', title: 'Visit Gili Trawangan' },
      ]);
      prisma.activityProposal.count.mockResolvedValue(1);
    });

    it('should return proposals with default pagination', async () => {
      const result = await service.findAll('user-1', 'trip-1', {});

      expect(prisma.activityProposal.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { tripId: 'trip-1' },
          skip: 0,
          take: 10,
        }),
      );
      expect(result.pagination).toEqual({
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      });
    });

    it('should apply search and status filters', async () => {
      await service.findAll('user-1', 'trip-1', {
        search: 'Gili',
        status: 'PENDING',
        page: '2',
        limit: '5',
        sortBy: 'title',
        order: 'asc',
      });

      expect(prisma.activityProposal.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            tripId: 'trip-1',
            status: 'PENDING',
            OR: [
              {
                title: {
                  contains: 'Gili',
                  mode: 'insensitive',
                },
              },
              {
                location: {
                  contains: 'Gili',
                  mode: 'insensitive',
                },
              },
            ],
          }),
          orderBy: { title: 'asc' },
          skip: 5,
          take: 5,
        }),
      );
    });

    it.each([
      ['invalid page', { page: '0' }],
      ['invalid page format', { page: 'abc' }],
      ['limit below minimum', { limit: '0' }],
      ['limit above maximum', { limit: '101' }],
      ['invalid sort field', { sortBy: 'location' }],
      ['invalid order', { order: 'random' }],
      ['invalid status', { status: 'UNKNOWN' }],
    ])('should reject %s', async (_description, query) => {
      await expect(
        service.findAll('user-1', 'trip-1', query as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject a non-member', async () => {
      prisma.tripMember.findFirst.mockResolvedValue(null);

      await expect(
        service.findAll('user-1', 'trip-1', {}),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('findOne', () => {
    it('should return a proposal for a trip member', async () => {
      const proposal = {
        id: 'proposal-1',
        tripId: 'trip-1',
        title: 'Visit Gili Trawangan',
      };

      prisma.activityProposal.findUnique.mockResolvedValue(proposal);
      prisma.tripMember.findFirst.mockResolvedValue({ role: 'MEMBER' });

      const result = await service.findOne('user-1', 'proposal-1');

      expect(result).toEqual({
        message: 'Proposal retrieved successfully',
        proposal,
      });
    });

    it('should throw when proposal does not exist', async () => {
      prisma.activityProposal.findUnique.mockResolvedValue(null);

      await expect(
        service.findOne('user-1', 'missing'),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject a user who is not a trip member', async () => {
      prisma.activityProposal.findUnique.mockResolvedValue({
        id: 'proposal-1',
        tripId: 'trip-1',
      });
      prisma.tripMember.findFirst.mockResolvedValue(null);

      await expect(
        service.findOne('user-1', 'proposal-1'),
      ).rejects.toThrow(ForbiddenException);
    });
  });

  describe('vote', () => {
    it('should submit a vote on a pending proposal', async () => {
      prisma.activityProposal.findUnique.mockResolvedValue({
        id: 'proposal-1',
        tripId: 'trip-1',
        status: 'PENDING',
      });
      prisma.tripMember.findFirst.mockResolvedValue({ role: 'MEMBER' });
      prisma.vote.upsert.mockResolvedValue({
        proposalId: 'proposal-1',
        userId: 'user-1',
        choice: 'YES',
      });

      const result = await service.vote(
        'user-1',
        'proposal-1',
        { choice: 'YES' } as any,
      );

      expect(prisma.vote.upsert).toHaveBeenCalledWith({
        where: {
          proposalId_userId: {
            proposalId: 'proposal-1',
            userId: 'user-1',
          },
        },
        create: {
          proposalId: 'proposal-1',
          userId: 'user-1',
          choice: 'YES',
        },
        update: { choice: 'YES' },
      });
      expect(result.message).toBe('Vote submitted successfully');
    });

    it('should throw when proposal does not exist', async () => {
      prisma.activityProposal.findUnique.mockResolvedValue(null);

      await expect(
        service.vote('user-1', 'missing', { choice: 'YES' } as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject voting on a decided proposal', async () => {
      prisma.activityProposal.findUnique.mockResolvedValue({
        id: 'proposal-1',
        tripId: 'trip-1',
        status: 'ACCEPTED',
      });
      prisma.tripMember.findFirst.mockResolvedValue({ role: 'MEMBER' });

      await expect(
        service.vote('user-1', 'proposal-1', { choice: 'YES' } as any),
      ).rejects.toThrow(BadRequestException);

      expect(prisma.vote.upsert).not.toHaveBeenCalled();
    });
  });

  describe('decide', () => {
    const proposal = {
      id: 'proposal-1',
      tripId: 'trip-1',
      title: 'Visit Gili Trawangan',
      createdById: 'member-1',
      status: 'PENDING',
    };

    it('should allow the owner to accept a proposal and notify its creator', async () => {
      prisma.activityProposal.findUnique.mockResolvedValue(proposal);
      prisma.tripMember.findFirst.mockResolvedValue({ role: 'OWNER' });
      prisma.activityProposal.update.mockResolvedValue({
        ...proposal,
        status: 'ACCEPTED',
      });
      notificationsService.create.mockResolvedValue({});

      const result = await service.decide(
        'owner-1',
        'proposal-1',
        { status: 'ACCEPTED' } as any,
      );

      expect(prisma.activityProposal.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'proposal-1' },
          data: expect.objectContaining({
            status: 'ACCEPTED',
            decidedById: 'owner-1',
          }),
        }),
      );
      expect(notificationsService.create).toHaveBeenCalled();
      expect(result.message).toBe('Proposal accepted successfully');
    });

    it('should reject a member who tries to decide a proposal', async () => {
      prisma.activityProposal.findUnique.mockResolvedValue(proposal);
      prisma.tripMember.findFirst.mockResolvedValue({ role: 'MEMBER' });

      await expect(
        service.decide('member-1', 'proposal-1', {
          status: 'ACCEPTED',
        } as any),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject a proposal that has already been decided', async () => {
      prisma.activityProposal.findUnique.mockResolvedValue({
        ...proposal,
        status: 'REJECTED',
      });
      prisma.tripMember.findFirst.mockResolvedValue({ role: 'OWNER' });

      await expect(
        service.decide('owner-1', 'proposal-1', {
          status: 'ACCEPTED',
        } as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('should not notify when the owner decides their own proposal', async () => {
      prisma.activityProposal.findUnique.mockResolvedValue({
        ...proposal,
        createdById: 'owner-1',
      });
      prisma.tripMember.findFirst.mockResolvedValue({ role: 'OWNER' });
      prisma.activityProposal.update.mockResolvedValue({
        ...proposal,
        status: 'REJECTED',
      });

      await service.decide('owner-1', 'proposal-1', {
        status: 'REJECTED',
      } as any);

      expect(notificationsService.create).not.toHaveBeenCalled();
    });
  });

  describe('implement', () => {
    const proposal = {
      id: 'proposal-1',
      tripId: 'trip-1',
      createdById: 'member-1',
      title: 'Visit Gili Trawangan',
      description: 'Explore the island',
      location: 'Gili Trawangan',
      estimatedCost: null,
      status: 'ACCEPTED',
    };

    const dto = {
      startAt: '2027-01-10T09:00:00.000Z',
      endAt: '2027-01-10T12:00:00.000Z',
    };

    it('should implement an accepted proposal into the itinerary', async () => {
      prisma.tripMember.findFirst.mockResolvedValue({ role: 'OWNER' });
      prisma.activityProposal.findFirst.mockResolvedValue(proposal);

      const activity = { id: 'activity-1', title: proposal.title };
      const updatedProposal = { ...proposal, status: 'IMPLEMENTED' };

      prisma.$transaction.mockImplementation(async (callback) =>
        callback({
          itineraryActivity: {
            create: jest.fn().mockResolvedValue(activity),
          },
          activityProposal: {
            update: jest.fn().mockResolvedValue(updatedProposal),
          },
        }),
      );

      const result = await service.implement(
        'owner-1',
        'trip-1',
        'proposal-1',
        dto as any,
      );

      expect(result).toEqual({
        message: 'Proposal successfully implemented into itinerary',
        activity,
        proposal: updatedProposal,
      });
    });

    it('should reject a non-owner', async () => {
      prisma.tripMember.findFirst.mockResolvedValue({ role: 'MEMBER' });

      await expect(
        service.implement('member-1', 'trip-1', 'proposal-1', dto as any),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should throw when proposal does not exist in the trip', async () => {
      prisma.tripMember.findFirst.mockResolvedValue({ role: 'OWNER' });
      prisma.activityProposal.findFirst.mockResolvedValue(null);

      await expect(
        service.implement('owner-1', 'trip-1', 'missing', dto as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject a proposal that has not been accepted', async () => {
      prisma.tripMember.findFirst.mockResolvedValue({ role: 'OWNER' });
      prisma.activityProposal.findFirst.mockResolvedValue({
        ...proposal,
        status: 'PENDING',
      });

      await expect(
        service.implement('owner-1', 'trip-1', 'proposal-1', dto as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject an end time that is not after the start time', async () => {
      prisma.tripMember.findFirst.mockResolvedValue({ role: 'OWNER' });
      prisma.activityProposal.findFirst.mockResolvedValue(proposal);

      await expect(
        service.implement('owner-1', 'trip-1', 'proposal-1', {
          startAt: '2027-01-10T12:00:00.000Z',
          endAt: '2027-01-10T09:00:00.000Z',
        } as any),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
