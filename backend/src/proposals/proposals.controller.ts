
import {
  Body,
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Request,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Request as ExpressRequest } from 'express';
import { ProposalsService } from './proposals.service';
import { CreateProposalDto } from './dto/create-proposal.dto';
import { VoteProposalDto } from './dto/vote-proposal.dto';
import { DecideProposalDto } from './dto/decide-proposal.dto';
import { ImplementProposalDto } from './dto/implement-proposal.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

interface AuthenticatedRequest extends ExpressRequest {
  user: {
    userId: string;
  };
}

interface ProposalQuery {
  search?: string;
  status?: string;
  page?: string;
  limit?: string;
  sortBy?: string;
  order?: string;
}

@Controller('trips/:tripId/proposals')
@UseGuards(JwtAuthGuard)
export class ProposalsController {
  constructor(
    private readonly proposalsService: ProposalsService,
  ) {}

  // Create proposal
  @Post()
  create(
    @Request() req: AuthenticatedRequest,
    @Param('tripId') tripId: string,
    @Body() dto: CreateProposalDto,
  ) {
    return this.proposalsService.create(
      req.user.userId,
      tripId,
      dto,
    );
  }

  // Get proposals with search, filter, pagination, and sorting
  @Get()
  findAll(
    @Request() req: AuthenticatedRequest,
    @Param('tripId') tripId: string,
    @Query() query: ProposalQuery,
  ) {
    return this.proposalsService.findAll(
      req.user.userId,
      tripId,
      query,
    );
  }

  // Get proposal detail
  @Get(':proposalId')
  findOne(
    @Request() req: AuthenticatedRequest,
    @Param('proposalId') proposalId: string,
  ) {
    return this.proposalsService.findOne(
      req.user.userId,
      proposalId,
    );
  }

  // Vote on proposal
  @Post(':proposalId/vote')
  vote(
    @Request() req: AuthenticatedRequest,
    @Param('proposalId') proposalId: string,
    @Body() dto: VoteProposalDto,
  ) {
    return this.proposalsService.vote(
      req.user.userId,
      proposalId,
      dto,
    );
  }

  // Owner decides proposal
  @Patch(':proposalId/decision')
  decide(
    @Request() req: AuthenticatedRequest,
    @Param('proposalId') proposalId: string,
    @Body() dto: DecideProposalDto,
  ) {
    return this.proposalsService.decide(
      req.user.userId,
      proposalId,
      dto,
    );
  }

  // Implement accepted proposal into itinerary
  @Post(':proposalId/implement')
  implement(
    @Request() req: AuthenticatedRequest,
    @Param('tripId') tripId: string,
    @Param('proposalId') proposalId: string,
    @Body() dto: ImplementProposalDto,
  ) {
    return this.proposalsService.implement(
      req.user.userId,
      tripId,
      proposalId,
      dto,
    );
  }
}
