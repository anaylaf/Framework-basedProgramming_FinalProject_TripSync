
import {
  Body,
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  Request,
  UseGuards,
} from '@nestjs/common';

import { Request as ExpressRequest } from 'express';

import { ItineraryService } from './itinerary.service';
import { CreateActivityDto } from './dto/create-activity.dto';
import { UpdateActivityDto } from './dto/update-activity.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('trips/:tripId/itinerary')
@UseGuards(JwtAuthGuard)
export class ItineraryController {
  constructor(
    private readonly itineraryService: ItineraryService,
  ) {}

  @Post()
  create(
    @Request()
    req: ExpressRequest & {
      user: {
        userId: string;
        email: string;
      };
    },
    @Param('tripId') tripId: string,
    @Body() dto: CreateActivityDto,
  ) {
    return this.itineraryService.create(
      req.user.userId,
      tripId,
      dto,
    );
  }

  @Get()
  findAll(
    @Request()
    req: ExpressRequest & {
      user: {
        userId: string;
        email: string;
      };
    },
    @Param('tripId') tripId: string,
  ) {
    return this.itineraryService.findAll(
      req.user.userId,
      tripId,
    );
  }

  @Get(':activityId')
  findOne(
    @Request()
    req: ExpressRequest & {
      user: {
        userId: string;
        email: string;
      };
    },
    @Param('tripId') tripId: string,
    @Param('activityId') activityId: string,
  ) {
    return this.itineraryService.findOne(
      req.user.userId,
      tripId,
      activityId,
    );
  }

  @Patch(':activityId')
  update(
    @Request()
    req: ExpressRequest & {
      user: {
        userId: string;
        email: string;
      };
    },
    @Param('tripId') tripId: string,
    @Param('activityId') activityId: string,
    @Body() dto: UpdateActivityDto,
  ) {
    return this.itineraryService.update(
      req.user.userId,
      tripId,
      activityId,
      dto,
    );
  }

  @Delete(':activityId')
  remove(
    @Request()
    req: ExpressRequest & {
      user: {
        userId: string;
        email: string;
      };
    },
    @Param('tripId') tripId: string,
    @Param('activityId') activityId: string,
  ) {
    return this.itineraryService.remove(
      req.user.userId,
      tripId,
      activityId,
    );
  }
}
