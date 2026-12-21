
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException,
  ConflictException,
  Logger,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateInvitationDto } from './dto/create-invitation.dto';
import { RespondInvitationDto } from './dto/respond-invitation.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { EmailService } from '../email/email.service';
import { NotificationType } from '@prisma/client';

import { randomBytes, createHash } from 'crypto';

@Injectable()
export class InvitationsService {
  private readonly logger = new Logger(InvitationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly notificationsService: NotificationsService,
    private readonly emailService: EmailService,
  ) {}

  // Create invitation
  async create(userId: string, dto: CreateInvitationDto) {
    const trip = await this.prisma.trip.findUnique({
      where: { id: dto.tripId },
    });

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    // Only the trip owner can invite members
    if (trip.ownerId !== userId) {
      throw new ForbiddenException(
        'Only the trip owner can invite members',
      );
    }

    const inviter = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (inviter?.email.toLowerCase() === dto.email.toLowerCase()) {
      throw new BadRequestException(
        'You cannot invite yourself',
      );
    }

    const invitedUser = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    // Prevent inviting an existing trip member
    if (invitedUser) {
      const existingMember = await this.prisma.tripMember.findFirst({
        where: {
          userId: invitedUser.id,
          tripId: dto.tripId,
        },
      });

      if (existingMember) {
        throw new ConflictException(
          'User is already a member of this trip',
        );
      }
    }

    // Prevent duplicate pending invitations
    const existingInvitation =
      await this.prisma.tripInvitation.findFirst({
        where: {
          tripId: dto.tripId,
          inviteeEmail: dto.email,
          status: 'PENDING',
        },
      });

    if (existingInvitation) {
      throw new ConflictException(
        'A pending invitation already exists for this email',
      );
    }

    // Generate secure invitation token
    const token = randomBytes(32).toString('hex');

    const tokenHash = createHash('sha256')
      .update(token)
      .digest('hex');

    // Invitation expires in 7 days
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Create invitation
    const invitation = await this.prisma.tripInvitation.create({
      data: {
        tripId: dto.tripId,
        senderId: userId,
        inviteeId: invitedUser?.id ?? null,
        inviteeEmail: dto.email,
        tokenHash,
        expiresAt,
      },
    });

    // Keep the in-app notification
    if (invitedUser) {
      await this.notificationsService.create(
        invitedUser.id,
        NotificationType.TRIP_INVITATION,
        'New Trip Invitation',
        `You have been invited to join ${trip.title}.`,
      );
    }

    // Send invitation email
    let emailSent = false;

    try {
      await this.emailService.sendInvitationEmail({
        to: dto.email,
        inviterName: inviter?.name ?? 'A TripSync user',
        tripTitle: trip.title,
        destination: trip.destination,
        startDate: trip.startDate,
        endDate: trip.endDate,
        token,
      });

      emailSent = true;
    } catch (error) {
      this.logger.error(
        `Failed to send invitation email to ${dto.email}`,
        error instanceof Error ? error.stack : String(error),
      );
    }

    return {
      message: 'Invitation created successfully',
      emailSent,
      invitation: {
        id: invitation.id,
        tripId: invitation.tripId,
        senderId: invitation.senderId,
        inviteeId: invitation.inviteeId,
        inviteeEmail: invitation.inviteeEmail,
        status: invitation.status,
        expiresAt: invitation.expiresAt,
        respondedAt: invitation.respondedAt,
        createdAt: invitation.createdAt,
      },
    };
  }

  // Accept invitation
  async accept(userId: string, dto: RespondInvitationDto) {
    const tokenHash = createHash('sha256')
      .update(dto.token)
      .digest('hex');

    const invitation = await this.prisma.tripInvitation.findUnique({
      where: { tokenHash },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (
      !user ||
      user.email.toLowerCase() !== invitation.inviteeEmail.toLowerCase()
    ) {
      throw new ForbiddenException(
        'This invitation is not intended for your account',
      );
    }

    if (invitation.status !== 'PENDING') {
      throw new BadRequestException(
        'This invitation is no longer pending',
      );
    }

    if (invitation.expiresAt < new Date()) {
      await this.prisma.tripInvitation.update({
        where: { id: invitation.id },
        data: { status: 'EXPIRED' },
      });

      throw new BadRequestException('Invitation has expired');
    }

    const existingMember = await this.prisma.tripMember.findFirst({
      where: {
        userId,
        tripId: invitation.tripId,
      },
    });

    if (existingMember) {
      throw new ConflictException(
        'You are already a member of this trip',
      );
    }

    // Add user as trip member and update invitation
    await this.prisma.$transaction(async (tx) => {
      await tx.tripMember.create({
        data: {
          userId,
          tripId: invitation.tripId,
          role: 'MEMBER',
        },
      });

      await tx.tripInvitation.update({
        where: { id: invitation.id },
        data: {
          status: 'ACCEPTED',
          inviteeId: userId,
          respondedAt: new Date(),
        },
      });
    });

    // Notify trip owner
    const trip = await this.prisma.trip.findUnique({
      where: { id: invitation.tripId },
      select: {
        ownerId: true,
        title: true,
      },
    });

    if (trip) {
      await this.notificationsService.create(
        trip.ownerId,
        NotificationType.INVITATION_ACCEPTED,
        'Invitation Accepted',
        `${user.name} has accepted your invitation to ${trip.title}.`,
      );
    }

    return {
      message: 'Invitation accepted successfully',
      tripId: invitation.tripId,
    };
  }

  // Decline invitation
  async decline(userId: string, dto: RespondInvitationDto) {
    const tokenHash = createHash('sha256')
      .update(dto.token)
      .digest('hex');

    const invitation = await this.prisma.tripInvitation.findUnique({
      where: { tokenHash },
    });

    if (!invitation) {
      throw new NotFoundException('Invitation not found');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (
      !user ||
      user.email.toLowerCase() !== invitation.inviteeEmail.toLowerCase()
    ) {
      throw new ForbiddenException(
        'This invitation is not intended for your account',
      );
    }

    if (invitation.status !== 'PENDING') {
      throw new BadRequestException(
        'This invitation is no longer pending',
      );
    }

    if (invitation.expiresAt < new Date()) {
      await this.prisma.tripInvitation.update({
        where: { id: invitation.id },
        data: { status: 'EXPIRED' },
      });

      throw new BadRequestException('Invitation has expired');
    }

    const updatedInvitation =
      await this.prisma.tripInvitation.update({
        where: { id: invitation.id },
        data: {
          status: 'DECLINED',
          inviteeId: userId,
          respondedAt: new Date(),
        },
      });

    return {
      message: 'Invitation declined successfully',
      invitation: {
        id: updatedInvitation.id,
        tripId: updatedInvitation.tripId,
        senderId: updatedInvitation.senderId,
        inviteeId: updatedInvitation.inviteeId,
        inviteeEmail: updatedInvitation.inviteeEmail,
        status: updatedInvitation.status,
        expiresAt: updatedInvitation.expiresAt,
        respondedAt: updatedInvitation.respondedAt,
        createdAt: updatedInvitation.createdAt,
      },
    };
  }
}
