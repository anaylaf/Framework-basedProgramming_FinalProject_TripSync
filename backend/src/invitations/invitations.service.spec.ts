
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { createHash } from 'crypto';
import { InvitationsService } from './invitations.service';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { EmailService } from '../email/email.service';

describe('InvitationsService', () => {
  let service: InvitationsService;

  const prisma = {
    trip: {
      findUnique: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
    tripMember: {
      findFirst: jest.fn(),
      create: jest.fn(),
    },
    tripInvitation: {
      findFirst: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    $transaction: jest.fn(),
  };

  const notificationsService = {
    create: jest.fn(),
  };

  const emailService = {
    sendInvitationEmail: jest.fn(),
  };

  const token = 'test-invitation-token';
  const tokenHash = createHash('sha256')
    .update(token)
    .digest('hex');

  const invitation = {
    id: 'invitation-1',
    tripId: 'trip-1',
    senderId: 'owner-1',
    inviteeId: 'member-1',
    inviteeEmail: 'member@example.com',
    tokenHash,
    status: 'PENDING',
    expiresAt: new Date(Date.now() + 86400000),
    respondedAt: null,
    createdAt: new Date(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InvitationsService,
        { provide: PrismaService, useValue: prisma },
        { provide: NotificationsService, useValue: notificationsService },
        { provide: EmailService, useValue: emailService },
      ],
    }).compile();

    service = module.get<InvitationsService>(InvitationsService);
  });

  describe('create', () => {
    const dto = {
      tripId: 'trip-1',
      email: 'member@example.com',
    };

    const trip = {
      id: 'trip-1',
      ownerId: 'owner-1',
      title: 'Lombok Trip',
      destination: 'Lombok',
      startDate: new Date('2027-01-10'),
      endDate: new Date('2027-01-15'),
    };

    const inviter = {
      id: 'owner-1',
      name: 'Nayla',
      email: 'owner@example.com',
    };

    beforeEach(() => {
      prisma.trip.findUnique.mockResolvedValue(trip);
      prisma.user.findUnique
        .mockResolvedValueOnce(inviter)
        .mockResolvedValueOnce({
          id: 'member-1',
          email: dto.email,
        });
      prisma.tripMember.findFirst.mockResolvedValue(null);
      prisma.tripInvitation.findFirst.mockResolvedValue(null);
      prisma.tripInvitation.create.mockImplementation(({ data }) =>
        Promise.resolve({
          ...invitation,
          ...data,
          id: 'invitation-1',
          status: 'PENDING',
          createdAt: new Date(),
          respondedAt: null,
        }),
      );
      notificationsService.create.mockResolvedValue({});
      emailService.sendInvitationEmail.mockResolvedValue({});
    });

    it('should create an invitation, notify the invitee, and send an email', async () => {
      const result = await service.create('owner-1', dto as any);

      expect(prisma.tripInvitation.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            tripId: 'trip-1',
            senderId: 'owner-1',
            inviteeId: 'member-1',
            inviteeEmail: dto.email,
            tokenHash: expect.any(String),
            expiresAt: expect.any(Date),
          }),
        }),
      );

      expect(notificationsService.create).toHaveBeenCalledWith(
        'member-1',
        'TRIP_INVITATION',
        'New Trip Invitation',
        'You have been invited to join Lombok Trip.',
      );

      expect(emailService.sendInvitationEmail).toHaveBeenCalledWith(
        expect.objectContaining({
          to: dto.email,
          inviterName: 'Nayla',
          tripTitle: 'Lombok Trip',
          token: expect.any(String),
        }),
      );

      expect(result.message).toBe('Invitation created successfully');
      expect(result.emailSent).toBe(true);
      expect(result.invitation).not.toHaveProperty('tokenHash');
      expect(result.invitation).not.toHaveProperty('token');
    });

    it('should create an invitation even when the email cannot be sent', async () => {
      emailService.sendInvitationEmail.mockRejectedValue(
        new Error('SMTP unavailable'),
      );

      const result = await service.create('owner-1', dto as any);

      expect(result.emailSent).toBe(false);
      expect(result.message).toBe('Invitation created successfully');
      expect(prisma.tripInvitation.create).toHaveBeenCalled();
    });

    it('should throw when the trip does not exist', async () => {
      prisma.trip.findUnique.mockResolvedValue(null);

      await expect(
        service.create('owner-1', dto as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject a user who is not the trip owner', async () => {
      prisma.trip.findUnique.mockResolvedValue({
        ...trip,
        ownerId: 'another-user',
      });

      await expect(
        service.create('owner-1', dto as any),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should prevent the owner from inviting themselves', async () => {
      prisma.user.findUnique
        .mockReset()
        .mockResolvedValueOnce(inviter);

      await expect(
        service.create('owner-1', {
          tripId: 'trip-1',
          email: 'OWNER@example.com',
        } as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('should reject an invitation to an existing trip member', async () => {
      prisma.user.findUnique
        .mockReset()
        .mockResolvedValueOnce(inviter)
        .mockResolvedValueOnce({
          id: 'member-1',
          email: dto.email,
        });

      prisma.tripMember.findFirst.mockResolvedValue({
        userId: 'member-1',
        tripId: 'trip-1',
      });

      await expect(
        service.create('owner-1', dto as any),
      ).rejects.toThrow(ConflictException);
    });

    it('should reject a duplicate pending invitation', async () => {
      prisma.tripInvitation.findFirst.mockResolvedValue({
        id: 'existing-invitation',
        status: 'PENDING',
      });

      await expect(
        service.create('owner-1', dto as any),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('accept', () => {
    const dto = { token };

    const user = {
      id: 'member-1',
      name: 'Member',
      email: 'member@example.com',
    };

    beforeEach(() => {
      prisma.tripInvitation.findUnique.mockResolvedValue(invitation);
      prisma.user.findUnique.mockResolvedValue(user);
      prisma.tripMember.findFirst.mockResolvedValue(null);

      prisma.$transaction.mockImplementation(async (callback) =>
        callback({
          tripMember: {
            create: jest.fn().mockResolvedValue({}),
          },
          tripInvitation: {
            update: jest.fn().mockResolvedValue({}),
          },
        }),
      );

      prisma.trip.findUnique.mockResolvedValue({
        ownerId: 'owner-1',
        title: 'Lombok Trip',
      });

      notificationsService.create.mockResolvedValue({});
    });

    it('should accept an invitation and add the user as a member', async () => {
      const result = await service.accept('member-1', dto as any);

      expect(prisma.tripInvitation.findUnique).toHaveBeenCalledWith({
        where: { tokenHash },
      });

      expect(prisma.$transaction).toHaveBeenCalled();
      expect(notificationsService.create).toHaveBeenCalledWith(
        'owner-1',
        'INVITATION_ACCEPTED',
        'Invitation Accepted',
        'Member has accepted your invitation to Lombok Trip.',
      );

      expect(result).toEqual({
        message: 'Invitation accepted successfully',
        tripId: 'trip-1',
      });
    });

    it('should throw when the invitation does not exist', async () => {
      prisma.tripInvitation.findUnique.mockResolvedValue(null);

      await expect(
        service.accept('member-1', dto as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject an invitation intended for another email', async () => {
      prisma.user.findUnique.mockResolvedValue({
        ...user,
        email: 'other@example.com',
      });

      await expect(
        service.accept('member-1', dto as any),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject an invitation that is no longer pending', async () => {
      prisma.tripInvitation.findUnique.mockResolvedValue({
        ...invitation,
        status: 'DECLINED',
      });

      await expect(
        service.accept('member-1', dto as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('should mark an expired invitation as expired', async () => {
      prisma.tripInvitation.findUnique.mockResolvedValue({
        ...invitation,
        expiresAt: new Date(Date.now() - 86400000),
      });

      prisma.tripInvitation.update.mockResolvedValue({});

      await expect(
        service.accept('member-1', dto as any),
      ).rejects.toThrow(BadRequestException);

      expect(prisma.tripInvitation.update).toHaveBeenCalledWith({
        where: { id: 'invitation-1' },
        data: { status: 'EXPIRED' },
      });
    });

    it('should reject a user who is already a trip member', async () => {
      prisma.tripMember.findFirst.mockResolvedValue({
        userId: 'member-1',
        tripId: 'trip-1',
      });

      await expect(
        service.accept('member-1', dto as any),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('decline', () => {
    const dto = { token };

    const user = {
      id: 'member-1',
      name: 'Member',
      email: 'member@example.com',
    };

    beforeEach(() => {
      prisma.tripInvitation.findUnique.mockResolvedValue(invitation);
      prisma.user.findUnique.mockResolvedValue(user);
      prisma.tripInvitation.update.mockResolvedValue({
        ...invitation,
        status: 'DECLINED',
        inviteeId: 'member-1',
        respondedAt: new Date(),
      });
    });

    it('should decline a pending invitation', async () => {
      const result = await service.decline('member-1', dto as any);

      expect(prisma.tripInvitation.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: 'invitation-1' },
          data: expect.objectContaining({
            status: 'DECLINED',
            inviteeId: 'member-1',
            respondedAt: expect.any(Date),
          }),
        }),
      );

      expect(result.message).toBe('Invitation declined successfully');
      expect(result.invitation.status).toBe('DECLINED');
    });

    it('should throw when the invitation does not exist', async () => {
      prisma.tripInvitation.findUnique.mockResolvedValue(null);

      await expect(
        service.decline('member-1', dto as any),
      ).rejects.toThrow(NotFoundException);
    });

    it('should reject an invitation intended for another email', async () => {
      prisma.user.findUnique.mockResolvedValue({
        ...user,
        email: 'other@example.com',
      });

      await expect(
        service.decline('member-1', dto as any),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should reject an invitation that is no longer pending', async () => {
      prisma.tripInvitation.findUnique.mockResolvedValue({
        ...invitation,
        status: 'ACCEPTED',
      });

      await expect(
        service.decline('member-1', dto as any),
      ).rejects.toThrow(BadRequestException);
    });

    it('should mark an expired invitation as expired', async () => {
      prisma.tripInvitation.findUnique.mockResolvedValue({
        ...invitation,
        expiresAt: new Date(Date.now() - 86400000),
      });

      prisma.tripInvitation.update.mockResolvedValue({});

      await expect(
        service.decline('member-1', dto as any),
      ).rejects.toThrow(BadRequestException);

      expect(prisma.tripInvitation.update).toHaveBeenCalledWith({
        where: { id: 'invitation-1' },
        data: { status: 'EXPIRED' },
      });
    });
  });
});
