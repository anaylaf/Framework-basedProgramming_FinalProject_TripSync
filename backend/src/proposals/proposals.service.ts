
import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';

import {
  ProposalStatus as PrismaProposalStatus,
  VoteChoice as PrismaVoteChoice,
  NotificationType,
} from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

import { CreateProposalDto } from './dto/create-proposal.dto';
import { VoteProposalDto } from './dto/vote-proposal.dto';
import { DecideProposalDto } from './dto/decide-proposal.dto';
import { ImplementProposalDto } from './dto/implement-proposal.dto';

interface ProposalQuery {
  search?: string;
  status?: string;
  page?: string;
  limit?: string;
  sortBy?: string;
  order?: string;
}

@Injectable()
export class ProposalsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
  ) {}

  // Check whether user is a member of the trip
  private async checkTripMembership(
    userId: string,
    tripId: string,
  ) {
    const membership = await this.prisma.tripMember.findFirst({
      where: {
        userId,
        tripId,
      },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You are not a member of this trip',
      );
    }

    return membership;
  }

  // Create a new activity proposal
  async create(
    userId: string,
    tripId: string,
    dto: CreateProposalDto,
  ) {
    await this.checkTripMembership(userId, tripId);

    const proposal = await this.prisma.activityProposal.create({
      data: {
        tripId,
        createdById: userId,
        title: dto.title,
        description: dto.description,
        location: dto.location,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    // Notify trip owner about the new proposal
    const trip = await this.prisma.trip.findUnique({
      where: { id: tripId },
      select: {
        ownerId: true,
        title: true,
      },
    });

    if (trip && trip.ownerId !== userId) {
      await this.notificationsService.create(
        trip.ownerId,
        NotificationType.NEW_PROPOSAL,
        'New Activity Proposal',
        `${proposal.createdBy.name} proposed "${proposal.title}" for ${trip.title}.`,
      );
    }

    return {
      message: 'Proposal created successfully',
      proposal,
    };
  }

  // Retrieve proposals with search, filter, pagination, and sorting
  async findAll(
    userId: string,
    tripId: string,
    query: ProposalQuery,
  ) {
    await this.checkTripMembership(userId, tripId);

    // Validate pagination
    const page = Number(query.page ?? 1);
    const limit = Number(query.limit ?? 10);

    if (!Number.isInteger(page) || page < 1) {
      throw new BadRequestException(
        'Page must be a positive integer',
      );
    }

    if (
      !Number.isInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      throw new BadRequestException(
        'Limit must be between 1 and 100',
      );
    }

    // Validate sorting
    const sortBy = query.sortBy ?? 'createdAt';
    const order = query.order ?? 'desc';

    const allowedSortFields = ['createdAt', 'title'];

    if (!allowedSortFields.includes(sortBy)) {
      throw new BadRequestException(
        'Invalid sortBy field. Use createdAt or title',
      );
    }

    if (!['asc', 'desc'].includes(order)) {
      throw new BadRequestException(
        'Order must be asc or desc',
      );
    }

    // Validate proposal status
    if (query.status) {
      const allowedStatuses = Object.values(
        PrismaProposalStatus,
      );

      if (!allowedStatuses.includes(
        query.status as PrismaProposalStatus,
      )) {
        throw new BadRequestException(
          'Invalid proposal status',
        );
      }
    }

    // Build filter conditions
    const where = {
      tripId,

      ...(query.search
        ? {
            OR: [
              {
                title: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
              {
                location: {
                  contains: query.search,
                  mode: 'insensitive' as const,
                },
              },
            ],
          }
        : {}),

      ...(query.status
        ? {
            status: query.status as PrismaProposalStatus,
          }
        : {}),
    };

    // Retrieve proposals and total count
    const [proposals, total] = await Promise.all([
      this.prisma.activityProposal.findMany({
        where,
        orderBy: {
          [sortBy]: order as 'asc' | 'desc',
        },
        skip: (page - 1) * limit,
        take: limit,
        include: {
          createdBy: {
            select: {
              id: true,
              name: true,
            },
          },
          votes: true,
        },
      }),

      this.prisma.activityProposal.count({
        where,
      }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      message: 'Proposals retrieved successfully',
      proposals,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    };
  }

  // Retrieve one proposal
  async findOne(userId: string, proposalId: string) {
    const proposal = await this.prisma.activityProposal.findUnique({
      where: { id: proposalId },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
          },
        },
        votes: {
          include: {
            user: {
              select: {
                id: true,
                name: true,
              },
            },
          },
        },
      },
    });

    if (!proposal) {
      throw new NotFoundException('Proposal not found');
    }

    await this.checkTripMembership(userId, proposal.tripId);

    return {
      message: 'Proposal retrieved successfully',
      proposal,
    };
  }

  // Vote on a proposal
  async vote(
    userId: string,
    proposalId: string,
    dto: VoteProposalDto,
  ) {
    const proposal = await this.prisma.activityProposal.findUnique({
      where: { id: proposalId },
    });

    if (!proposal) {
      throw new NotFoundException('Proposal not found');
    }

    await this.checkTripMembership(userId, proposal.tripId);

    if (proposal.status !== PrismaProposalStatus.PENDING) {
      throw new BadRequestException(
        'Voting is only allowed for pending proposals',
      );
    }

    const choice = dto.choice as PrismaVoteChoice;

    const vote = await this.prisma.vote.upsert({
      where: {
        proposalId_userId: {
          proposalId,
          userId,
        },
      },
      create: {
        proposalId,
        userId,
        choice,
      },
      update: {
        choice,
      },
    });

    return {
      message: 'Vote submitted successfully',
      vote,
    };
  }

  // Owner accepts or rejects a proposal
  async decide(
    userId: string,
    proposalId: string,
    dto: DecideProposalDto,
  ) {
    const proposal = await this.prisma.activityProposal.findUnique({
      where: { id: proposalId },
    });

    if (!proposal) {
      throw new NotFoundException('Proposal not found');
    }

    const membership = await this.checkTripMembership(
      userId,
      proposal.tripId,
    );

    if (membership.role !== 'OWNER') {
      throw new ForbiddenException(
        'Only the trip owner can decide a proposal',
      );
    }

    if (proposal.status !== PrismaProposalStatus.PENDING) {
      throw new BadRequestException(
        'This proposal has already been decided',
      );
    }

    const status = dto.status as PrismaProposalStatus;

    const updatedProposal =
      await this.prisma.activityProposal.update({
        where: { id: proposalId },
        data: {
          status,
          decidedById: userId,
          decidedAt: new Date(),
        },
      });

    if (proposal.createdById !== userId) {
      await this.notificationsService.create(
        proposal.createdById,
        NotificationType.PROPOSAL_DECISION,
        'Proposal Decision Updated',
        `Your proposal "${proposal.title}" has been ${status.toLowerCase()}.`,
      );
    }

    return {
      message: `Proposal ${status.toLowerCase()} successfully`,
      proposal: updatedProposal,
    };
  }

  // Implement an accepted proposal into the itinerary
  async implement(
    userId: string,
    tripId: string,
    proposalId: string,
    dto: ImplementProposalDto,
  ) {
    const membership = await this.checkTripMembership(
      userId,
      tripId,
    );

    if (membership.role !== 'OWNER') {
      throw new ForbiddenException(
        'Only the trip owner can implement a proposal',
      );
    }

    const proposal = await this.prisma.activityProposal.findFirst({
      where: {
        id: proposalId,
        tripId,
      },
    });

    if (!proposal) {
      throw new NotFoundException('Proposal not found');
    }

    if (proposal.status !== 'ACCEPTED') {
      throw new BadRequestException(
        'Only accepted proposals can be implemented',
      );
    }

    const startAt = new Date(dto.startAt);
    const endAt = new Date(dto.endAt);

    if (endAt <= startAt) {
      throw new BadRequestException(
        'End time must be after start time',
      );
    }

    const result = await this.prisma.$transaction(async (tx) => {
      const activity = await tx.itineraryActivity.create({
        data: {
          tripId,
          createdById: proposal.createdById,
          title: proposal.title,
          description: proposal.description,
          location: proposal.location,
          startAt,
          endAt,
          estimatedCost: proposal.estimatedCost,
        },
      });

      const updatedProposal =
        await tx.activityProposal.update({
          where: { id: proposalId },
          data: {
            status: 'IMPLEMENTED',
          },
        });

      return {
        activity,
        proposal: updatedProposal,
      };
    });

    return {
      message: 'Proposal successfully implemented into itinerary',
      ...result,
    };
  }
}
