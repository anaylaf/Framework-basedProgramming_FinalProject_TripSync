
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';

import { TripsService } from './trips.service';
import { CreateTripDto } from './dto/create-trip.dto';
import { UpdateTripDto } from './dto/update-trip.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

interface AuthenticatedRequest extends ExpressRequest {
  user: {
    userId: string;
    email: string;
  };
}

@Controller('trips')
@UseGuards(JwtAuthGuard)
export class TripsController {
  constructor(private readonly tripsService: TripsService) {}

  @Post()
  create(
    @Request() req: AuthenticatedRequest,
    @Body() dto: CreateTripDto,
  ) {
    return this.tripsService.create(req.user.userId, dto);
  }

  @Get()
  findAll(
    @Request() req: AuthenticatedRequest,
    @Query() query: {
      search?: string;
      dateFrom?: string;
      dateTo?: string;
      page?: string;
      limit?: string;
      sortBy?: string;
      order?: string;
    },
  ) {
    return this.tripsService.findAll(req.user.userId, query);
  }

  @Get(':id')
  findOne(
    @Request() req: AuthenticatedRequest,
    @Param('id') tripId: string,
  ) {
    return this.tripsService.findOne(req.user.userId, tripId);
  }

  @Patch(':id')
  update(
    @Request() req: AuthenticatedRequest,
    @Param('id') tripId: string,
    @Body() dto: UpdateTripDto,
  ) {
    return this.tripsService.update(req.user.userId, tripId, dto);
  }

  @Delete(':id')
  remove(
    @Request() req: AuthenticatedRequest,
    @Param('id') tripId: string,
  ) {
    return this.tripsService.remove(req.user.userId, tripId);
  }
}
