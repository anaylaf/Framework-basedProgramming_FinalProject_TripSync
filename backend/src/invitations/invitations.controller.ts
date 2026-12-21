import {
  Body,
  Controller,
  Post,
  UseGuards,
  Request,
} from '@nestjs/common';

import { Request as ExpressRequest } from 'express';

import { InvitationsService } from './invitations.service';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RespondInvitationDto } from './dto/respond-invitation.dto';

@Controller('invitations')
@UseGuards(JwtAuthGuard)
export class InvitationsController {
  constructor(
    private readonly invitationsService: InvitationsService,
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
    @Body() dto: CreateInvitationDto,
  ) {
    return this.invitationsService.create(
      req.user.userId,
      dto,
    );
  }
  @Post('accept')
    accept(
    @Request()
    req: ExpressRequest & {
        user: {
        userId: string;
        email: string;
        };
    },
    @Body() dto: RespondInvitationDto,
    ) {
    return this.invitationsService.accept(req.user.userId, dto);
    }

    @Post('decline')
    decline(
    @Request()
    req: ExpressRequest & {
        user: {
        userId: string;
        email: string;
        };
    },
    @Body() dto: RespondInvitationDto,
    ) {
    return this.invitationsService.decline(req.user.userId, dto);
    }
}