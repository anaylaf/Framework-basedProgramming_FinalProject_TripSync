
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateActivityDto } from './dto/create-activity.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';

@Injectable()
export class ItineraryService {
  constructor(private prisma: PrismaService) {}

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

  // Create activity
  async create(
    userId: string,
    tripId: string,
    dto: CreateActivityDto,
  ) {
    await this.checkTripMembership(userId, tripId);

    const startAt = new Date(dto.startTime);
    const endAt = new Date(dto.endTime);

    if (endAt <= startAt) {
      throw new BadRequestException(
        'Activity end time must be after start time',
      );
    }

    const trip = await this.prisma.trip.findUnique({
      where: { id: tripId },
    });

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    if (
      startAt < trip.startDate ||
      endAt > trip.endDate
    ) {
      throw new BadRequestException(
        'Activity must be within the trip date range',
      );
    }

    const activity = await this.prisma.itineraryActivity.create({
      data: {
        tripId,
        createdById: userId,
        title: dto.title,
        location: dto.location,
        description: dto.description,
        startAt,
        endAt,
      },
    });

    return {
      message: 'Activity created successfully',
      activity,
    };
  }

  // Get all activities in a trip
  async findAll(userId: string, tripId: string) {
    await this.checkTripMembership(userId, tripId);

    const activities = await this.prisma.itineraryActivity.findMany({
      where: { tripId },
      orderBy: { startAt: 'asc' },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    return {
      message: 'Activities retrieved successfully',
      activities,
    };
  }

  // Get one activity
  async findOne(
    userId: string,
    tripId: string,
    activityId: string,
  ) {
    await this.checkTripMembership(userId, tripId);

    const activity = await this.prisma.itineraryActivity.findFirst({
      where: {
        id: activityId,
        tripId,
      },
      include: {
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!activity) {
      throw new NotFoundException('Activity not found');
    }

    return {
      message: 'Activity retrieved successfully',
      activity,
    };
  }

  // Update activity
  async update(
    userId: string,
    tripId: string,
    activityId: string,
    dto: UpdateActivityDto,
  ) {
    await this.checkTripMembership(userId, tripId);

    const activity = await this.prisma.itineraryActivity.findFirst({
      where: {
        id: activityId,
        tripId,
      },
    });

    if (!activity) {
      throw new NotFoundException('Activity not found');
    }

    const startAt = dto.startTime
      ? new Date(dto.startTime)
      : activity.startAt;

    const endAt = dto.endTime
      ? new Date(dto.endTime)
      : activity.endAt;

    if (endAt <= startAt) {
      throw new BadRequestException(
        'Activity end time must be after start time',
      );
    }

    const trip = await this.prisma.trip.findUnique({
      where: { id: tripId },
    });

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    if (
      startAt < trip.startDate ||
      endAt > trip.endDate
    ) {
      throw new BadRequestException(
        'Activity must be within the trip date range',
      );
    }

    const updatedActivity =
      await this.prisma.itineraryActivity.update({
        where: { id: activityId },
        data: {
          ...(dto.title !== undefined && {
            title: dto.title,
          }),
          ...(dto.location !== undefined && {
            location: dto.location,
          }),
          ...(dto.description !== undefined && {
            description: dto.description,
          }),
          ...(dto.startTime !== undefined && {
            startAt,
          }),
          ...(dto.endTime !== undefined && {
            endAt,
          }),
        },
      });

    return {
      message: 'Activity updated successfully',
      activity: updatedActivity,
    };
  }

  // Delete activity
  async remove(
    userId: string,
    tripId: string,
    activityId: string,
  ) {
    await this.checkTripMembership(userId, tripId);

    const activity = await this.prisma.itineraryActivity.findFirst({
      where: {
        id: activityId,
        tripId,
      },
    });

    if (!activity) {
      throw new NotFoundException('Activity not found');
    }

    await this.prisma.itineraryActivity.delete({
      where: { id: activityId },
    });

    return {
      message: 'Activity deleted successfully',
    };
  }
}
