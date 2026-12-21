
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTripDto } from './dto/create-trip.dto';
import { UpdateTripDto } from './dto/update-trip.dto';

interface FindTripsQuery {
  search?: string;
  dateFrom?: string;
  dateTo?: string;
  page?: string;
  limit?: string;
  sortBy?: string;
  order?: string;
}

@Injectable()
export class TripsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateTripDto) {
    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);

    if (endDate < startDate) {
      throw new BadRequestException(
        'End date must be after or equal to start date',
      );
    }

    const trip = await this.prisma.$transaction(async (tx) => {
      const newTrip = await tx.trip.create({
        data: {
          title: dto.title,
          destination: dto.destination,
          description: dto.description,
          startDate,
          endDate,
          ownerId: userId,
        },
      });

      await tx.tripMember.create({
        data: {
          userId,
          tripId: newTrip.id,
          role: 'OWNER',
        },
      });

      return newTrip;
    });

    return {
      message: 'Trip created successfully',
      trip,
    };
  }

  async findAll(userId: string, query: FindTripsQuery = {}) {
    // Pagination
    const page = Number(query.page ?? 1);
    const limit = Number(query.limit ?? 10);

    if (!Number.isInteger(page) || page < 1) {
      throw new BadRequestException('Page must be a positive integer');
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
      throw new BadRequestException(
        'Limit must be an integer between 1 and 100',
      );
    }

    // Sorting
    const allowedSortFields = [
      'startDate',
      'endDate',
      'createdAt',
      'title',
    ] as const;

    type SortField = (typeof allowedSortFields)[number];

    const sortBy = query.sortBy ?? 'startDate';

    if (!allowedSortFields.includes(sortBy as SortField)) {
      throw new BadRequestException(
        `sortBy must be one of: ${allowedSortFields.join(', ')}`,
      );
    }

    const order = query.order ?? 'asc';

    if (order !== 'asc' && order !== 'desc') {
      throw new BadRequestException(
        'Order must be either asc or desc',
      );
    }

    // Base condition: only trips the user belongs to
    const where: Prisma.TripWhereInput = {
      members: {
        some: {
          userId,
        },
      },
    };

    // Search by trip title or destination
    if (query.search?.trim()) {
      const search = query.search.trim();

      where.OR = [
        {
          title: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          destination: {
            contains: search,
            mode: 'insensitive',
          },
        },
      ];
    }

    // Date range filter
    const dateFilter: Prisma.DateTimeFilter = {};

    if (query.dateFrom) {
      const dateFrom = new Date(query.dateFrom);

      if (Number.isNaN(dateFrom.getTime())) {
        throw new BadRequestException('Invalid dateFrom value');
      }

      dateFilter.gte = dateFrom;
    }

    if (query.dateTo) {
      const dateTo = new Date(query.dateTo);

      if (Number.isNaN(dateTo.getTime())) {
        throw new BadRequestException('Invalid dateTo value');
      }

      if (query.dateFrom && dateTo < new Date(query.dateFrom)) {
        throw new BadRequestException(
          'dateTo must be after or equal to dateFrom',
        );
      }

      dateFilter.lte = dateTo;
    }

    // Return trips that overlap the requested date range
    if (query.dateFrom || query.dateTo) {
      where.AND = [
        {
          startDate: query.dateTo
            ? { lte: new Date(query.dateTo) }
            : undefined,
        },
        {
          endDate: query.dateFrom
            ? { gte: new Date(query.dateFrom) }
            : undefined,
        },
      ];
    }

    const skip = (page - 1) * limit;

    const [trips, total] = await this.prisma.$transaction([
      this.prisma.trip.findMany({
        where,
        include: {
          members: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  email: true,
                },
              },
            },
          },
          _count: {
            select: {
              activities: true,
              proposals: true,
            },
          },
        },
        orderBy: {
          [sortBy]: order,
        },
        skip,
        take: limit,
      }),
      this.prisma.trip.count({ where }),
    ]);

    return {
      message: 'Trips retrieved successfully',
      trips,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        hasNextPage: page * limit < total,
        hasPreviousPage: page > 1,
      },
    };
  }

  async findOne(userId: string, tripId: string) {
    const trip = await this.prisma.trip.findFirst({
      where: {
        id: tripId,
        members: {
          some: {
            userId,
          },
        },
      },
      
        include: {
        members: {
            include: {
            user: {
                select: {
                id: true,
                name: true,
                email: true,
                },
            },
            },
        },
        activities: true,
        proposals: true,
        files: true,
        _count: {
            select: {
            activities: true,
            proposals: true,
            },
        },
        },

    });

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    return {
      message: 'Trip retrieved successfully',
      trip,
    };
  }

  async update(userId: string, tripId: string, dto: UpdateTripDto) {
    const trip = await this.prisma.trip.findUnique({
      where: { id: tripId },
    });

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    if (trip.ownerId !== userId) {
      throw new ForbiddenException(
        'Only the trip owner can update this trip',
      );
    }

    const startDate = dto.startDate
      ? new Date(dto.startDate)
      : trip.startDate;

    const endDate = dto.endDate
      ? new Date(dto.endDate)
      : trip.endDate;

    if (endDate < startDate) {
      throw new BadRequestException(
        'End date must be after or equal to start date',
      );
    }

    const updatedTrip = await this.prisma.trip.update({
      where: { id: tripId },
      data: {
        ...dto,
        startDate: dto.startDate ? startDate : undefined,
        endDate: dto.endDate ? endDate : undefined,
      },
    });

    return {
      message: 'Trip updated successfully',
      trip: updatedTrip,
    };
  }

  async remove(userId: string, tripId: string) {
    const trip = await this.prisma.trip.findUnique({
      where: { id: tripId },
    });

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    if (trip.ownerId !== userId) {
      throw new ForbiddenException(
        'Only the trip owner can delete this trip',
      );
    }

    await this.prisma.trip.delete({
      where: { id: tripId },
    });

    return {
      message: 'Trip deleted successfully',
    };
  }
}
