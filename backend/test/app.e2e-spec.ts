
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from './../src/app.module';
import { EmailService } from './../src/email/email.service';

describe('TripSync API (e2e)', () => {
  let app: INestApplication;

  let accessToken: string;
  let inviteeAccessToken: string;
  let wrongUserAccessToken: string;
  let declineUserAccessToken: string;

  let tripId: string;
  let activityId: string;

  let proposalId: string;
  let rejectedProposalId: string;

  let acceptInvitationToken: string;
  let declineInvitationToken: string;

  const uniqueId = Date.now();

  const owner = {
    name: 'E2E Test Owner',
    email: `e2e-owner-${uniqueId}@example.com`,
    password: 'TripSyncTest123',
  };

  const invitee = {
    name: 'E2E Test Invitee',
    email: `e2e-invitee-${uniqueId}@example.com`,
    password: 'TripSyncTest123',
  };

  const wrongUser = {
    name: 'E2E Wrong User',
    email: `e2e-wrong-${uniqueId}@example.com`,
    password: 'TripSyncTest123',
  };

  const declineUser = {
    name: 'E2E Decline User',
    email: `e2e-decline-${uniqueId}@example.com`,
    password: 'TripSyncTest123',
  };

  // Capture invitation tokens from mocked email service
  const sentInvitationTokens = new Map<string, string>();

  const emailServiceMock = {
    sendInvitationEmail: jest.fn(
      async (data: { to: string; token: string }) => {
        sentInvitationTokens.set(data.to, data.token);
      },
    ),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule =
      await Test.createTestingModule({
        imports: [AppModule],
      })
        .overrideProvider(EmailService)
        .useValue(emailServiceMock)
        .compile();

    app = moduleFixture.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // =========================
  // AUTHENTICATION
  // =========================

  describe('Authentication', () => {
    it('POST /auth/register - should register owner', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send(owner)
        .expect(201);

      expect(response.body.message).toBe('Registration successful');
      expect(response.body.user.email).toBe(owner.email);
      expect(response.body.accessToken).toBeDefined();

      accessToken = response.body.accessToken;
    });

    it('POST /auth/register - should reject duplicate email', async () => {
      await request(app.getHttpServer())
        .post('/auth/register')
        .send(owner)
        .expect(409);
    });

    it('POST /auth/login - should login successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: owner.email,
          password: owner.password,
        })
        .expect(201);

      expect(response.body.message).toBe('Login successful');
      expect(response.body.accessToken).toBeDefined();

      accessToken = response.body.accessToken;
    });

    it('POST /auth/login - should reject incorrect password', async () => {
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({
          email: owner.email,
          password: 'WrongPassword123',
        })
        .expect(401);
    });

    it('GET /auth/profile - should return authenticated profile', async () => {
      const response = await request(app.getHttpServer())
        .get('/auth/profile')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.userId).toBeDefined();
      expect(response.body.email).toBe(owner.email);
    });

    it('GET /auth/profile - should reject unauthenticated request', async () => {
      await request(app.getHttpServer())
        .get('/auth/profile')
        .expect(401);
    });

    it('POST /auth/register - should register invitee', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send(invitee)
        .expect(201);

      expect(response.body.user.email).toBe(invitee.email);
      inviteeAccessToken = response.body.accessToken;
    });

    it('POST /auth/register - should register wrong user', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send(wrongUser)
        .expect(201);

      wrongUserAccessToken = response.body.accessToken;
    });

    it('POST /auth/register - should register decline user', async () => {
      const response = await request(app.getHttpServer())
        .post('/auth/register')
        .send(declineUser)
        .expect(201);

      declineUserAccessToken = response.body.accessToken;
    });
  });

  // =========================
  // TRIPS
  // =========================

  describe('Trips', () => {
    it('POST /trips - should reject unauthenticated request', async () => {
      await request(app.getHttpServer())
        .post('/trips')
        .send({
          title: 'Bali Trip',
          destination: 'Bali',
          startDate: '2027-01-10',
          endDate: '2027-01-15',
        })
        .expect(401);
    });

    it('POST /trips - should reject invalid input', async () => {
      await request(app.getHttpServer())
        .post('/trips')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: '',
        })
        .expect(400);
    });

    it('POST /trips - should create a new trip', async () => {
      const response = await request(app.getHttpServer())
        .post('/trips')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'E2E Bali Trip',
          destination: 'Bali, Indonesia',
          description: 'Trip created during E2E testing',
          startDate: '2027-01-10',
          endDate: '2027-01-15',
        })
        .expect(201);

      expect(response.body.message).toBe('Trip created successfully');
      expect(response.body.trip.id).toBeDefined();

      tripId = response.body.trip.id;
    });

    it('GET /trips - should return user trips', async () => {
      const response = await request(app.getHttpServer())
        .get('/trips')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.trips).toBeInstanceOf(Array);
      expect(
        response.body.trips.some((trip) => trip.id === tripId),
      ).toBe(true);
    });

    it('GET /trips - should support search and pagination', async () => {
      const response = await request(app.getHttpServer())
        .get('/trips')
        .query({
          search: 'E2E Bali',
          page: 1,
          limit: 5,
          sortBy: 'title',
          order: 'asc',
        })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.trips).toBeInstanceOf(Array);
      expect(response.body.trips.length).toBeGreaterThanOrEqual(1);
      expect(response.body.trips[0].id).toBe(tripId);
      expect(response.body.pagination.limit).toBe(5);
    });

    it('GET /trips/:id - should return trip details', async () => {
      const response = await request(app.getHttpServer())
        .get(`/trips/${tripId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.trip.id).toBe(tripId);
      expect(response.body.trip.title).toBe('E2E Bali Trip');
    });

    it('GET /trips/:id - should return 404 for nonexistent trip', async () => {
      await request(app.getHttpServer())
        .get('/trips/nonexistent-trip-id')
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });
  });

  // =========================
  // INVITATIONS
  // =========================

  describe('Invitations', () => {
    it('POST /invitations - should reject unauthenticated request', async () => {
      await request(app.getHttpServer())
        .post('/invitations')
        .send({
          tripId,
          email: invitee.email,
        })
        .expect(401);
    });

    it('POST /invitations - should reject invalid input', async () => {
      await request(app.getHttpServer())
        .post('/invitations')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          tripId: '',
          email: 'invalid-email',
        })
        .expect(400);
    });

    it('POST /invitations - should reject invitation from non-owner', async () => {
      await request(app.getHttpServer())
        .post('/invitations')
        .set('Authorization', `Bearer ${inviteeAccessToken}`)
        .send({
          tripId,
          email: wrongUser.email,
        })
        .expect(403);
    });

    it('POST /invitations - should reject self-invitation', async () => {
      await request(app.getHttpServer())
        .post('/invitations')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          tripId,
          email: owner.email,
        })
        .expect(400);
    });

    it('POST /invitations - should create invitation successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/invitations')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          tripId,
          email: invitee.email,
        })
        .expect(201);

      expect(response.body.message).toBe(
        'Invitation created successfully',
      );
      expect(response.body.emailSent).toBe(true);
      expect(response.body.invitation.status).toBe('PENDING');
      expect(response.body.invitation.inviteeEmail).toBe(
        invitee.email,
      );

      // Token must not be exposed in the API response
      expect(response.body.invitation.token).toBeUndefined();

      acceptInvitationToken =
        sentInvitationTokens.get(invitee.email)!;

      expect(acceptInvitationToken).toBeDefined();
    });

    it('POST /invitations - should reject duplicate pending invitation', async () => {
      await request(app.getHttpServer())
        .post('/invitations')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          tripId,
          email: invitee.email,
        })
        .expect(409);
    });

    it('POST /invitations/accept - should reject wrong account', async () => {
      await request(app.getHttpServer())
        .post('/invitations/accept')
        .set('Authorization', `Bearer ${wrongUserAccessToken}`)
        .send({
          token: acceptInvitationToken,
        })
        .expect(403);
    });

    it('POST /invitations/accept - should accept invitation', async () => {
      const response = await request(app.getHttpServer())
        .post('/invitations/accept')
        .set('Authorization', `Bearer ${inviteeAccessToken}`)
        .send({
          token: acceptInvitationToken,
        })
        .expect(201);

      expect(response.body.message).toBe(
        'Invitation accepted successfully',
      );
      expect(response.body.tripId).toBe(tripId);
    });

    it('POST /invitations/accept - should reject already accepted invitation', async () => {
      await request(app.getHttpServer())
        .post('/invitations/accept')
        .set('Authorization', `Bearer ${inviteeAccessToken}`)
        .send({
          token: acceptInvitationToken,
        })
        .expect(400);
    });

    it('GET /trips - invitee should now be a trip member', async () => {
      const response = await request(app.getHttpServer())
        .get('/trips')
        .set('Authorization', `Bearer ${inviteeAccessToken}`)
        .expect(200);

      expect(
        response.body.trips.some((trip) => trip.id === tripId),
      ).toBe(true);
    });

    it('POST /invitations - should create another invitation for decline test', async () => {
      const response = await request(app.getHttpServer())
        .post('/invitations')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          tripId,
          email: declineUser.email,
        })
        .expect(201);

      expect(response.body.invitation.status).toBe('PENDING');

      declineInvitationToken =
        sentInvitationTokens.get(declineUser.email)!;

      expect(declineInvitationToken).toBeDefined();
    });

    it('POST /invitations/decline - should decline invitation', async () => {
      const response = await request(app.getHttpServer())
        .post('/invitations/decline')
        .set('Authorization', `Bearer ${declineUserAccessToken}`)
        .send({
          token: declineInvitationToken,
        })
        .expect(201);

      expect(response.body.message).toBe(
        'Invitation declined successfully',
      );
      expect(response.body.invitation.status).toBe('DECLINED');
    });

    it('POST /invitations/decline - should reject already declined invitation', async () => {
      await request(app.getHttpServer())
        .post('/invitations/decline')
        .set('Authorization', `Bearer ${declineUserAccessToken}`)
        .send({
          token: declineInvitationToken,
        })
        .expect(400);
    });

    it('POST /invitations/accept - should reject nonexistent token', async () => {
      await request(app.getHttpServer())
        .post('/invitations/accept')
        .set('Authorization', `Bearer ${wrongUserAccessToken}`)
        .send({
          token: 'invalid-invitation-token',
        })
        .expect(404);
    });
  });

  // =========================
  // ITINERARY
  // =========================

  describe('Itinerary', () => {
    const activityData = {
      title: 'Visit Ubud',
      location: 'Ubud, Bali',
      description: 'Explore Ubud during the Bali trip',
      startTime: '2027-01-11T09:00:00.000Z',
      endTime: '2027-01-11T11:00:00.000Z',
    };

    it('POST /trips/:tripId/itinerary - should reject unauthenticated request', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/itinerary`)
        .send(activityData)
        .expect(401);
    });

    it('POST /trips/:tripId/itinerary - should reject non-member', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/itinerary`)
        .set('Authorization', `Bearer ${wrongUserAccessToken}`)
        .send(activityData)
        .expect(403);
    });

    it('POST /trips/:tripId/itinerary - should reject invalid input', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/itinerary`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: '',
          location: '',
          startTime: 'invalid-date',
          endTime: 'invalid-date',
        })
        .expect(400);
    });

    it('POST /trips/:tripId/itinerary - should reject end time before start time', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/itinerary`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          ...activityData,
          startTime: '2027-01-11T11:00:00.000Z',
          endTime: '2027-01-11T09:00:00.000Z',
        })
        .expect(400);
    });

    it('POST /trips/:tripId/itinerary - should reject activity outside trip date range', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/itinerary`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          ...activityData,
          startTime: '2027-01-16T09:00:00.000Z',
          endTime: '2027-01-16T11:00:00.000Z',
        })
        .expect(400);
    });

    it('POST /trips/:tripId/itinerary - should create activity successfully', async () => {
      const response = await request(app.getHttpServer())
        .post(`/trips/${tripId}/itinerary`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(activityData)
        .expect(201);

      expect(response.body.message).toBe(
        'Activity created successfully',
      );
      expect(response.body.activity.id).toBeDefined();
      expect(response.body.activity.title).toBe(activityData.title);
      expect(response.body.activity.location).toBe(
        activityData.location,
      );

      activityId = response.body.activity.id;
    });

    it('GET /trips/:tripId/itinerary - should return all activities for a member', async () => {
      const response = await request(app.getHttpServer())
        .get(`/trips/${tripId}/itinerary`)
        .set('Authorization', `Bearer ${inviteeAccessToken}`)
        .expect(200);

      expect(response.body.message).toBe(
        'Activities retrieved successfully',
      );
      expect(response.body.activities).toBeInstanceOf(Array);
      expect(
        response.body.activities.some(
          (activity) => activity.id === activityId,
        ),
      ).toBe(true);
    });

    it('GET /trips/:tripId/itinerary - should reject non-member', async () => {
      await request(app.getHttpServer())
        .get(`/trips/${tripId}/itinerary`)
        .set('Authorization', `Bearer ${wrongUserAccessToken}`)
        .expect(403);
    });

    it('GET /trips/:tripId/itinerary/:activityId - should return activity details', async () => {
      const response = await request(app.getHttpServer())
        .get(`/trips/${tripId}/itinerary/${activityId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.message).toBe(
        'Activity retrieved successfully',
      );
      expect(response.body.activity.id).toBe(activityId);
      expect(response.body.activity.title).toBe(activityData.title);
    });

    it('GET /trips/:tripId/itinerary/:activityId - should return 404 for nonexistent activity', async () => {
      await request(app.getHttpServer())
        .get(`/trips/${tripId}/itinerary/nonexistent-activity-id`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });

    it('PATCH /trips/:tripId/itinerary/:activityId - should update activity as a member', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/trips/${tripId}/itinerary/${activityId}`)
        .set('Authorization', `Bearer ${inviteeAccessToken}`)
        .send({
          title: 'Visit Ubud and Monkey Forest',
          description: 'Updated by another trip member',
        })
        .expect(200);

      expect(response.body.message).toBe(
        'Activity updated successfully',
      );
      expect(response.body.activity.title).toBe(
        'Visit Ubud and Monkey Forest',
      );
      expect(response.body.activity.description).toBe(
        'Updated by another trip member',
      );
    });

    it('PATCH /trips/:tripId/itinerary/:activityId - should reject invalid time range', async () => {
      await request(app.getHttpServer())
        .patch(`/trips/${tripId}/itinerary/${activityId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          startTime: '2027-01-11T12:00:00.000Z',
          endTime: '2027-01-11T10:00:00.000Z',
        })
        .expect(400);
    });

    it('PATCH /trips/:tripId/itinerary/:activityId - should reject non-member', async () => {
      await request(app.getHttpServer())
        .patch(`/trips/${tripId}/itinerary/${activityId}`)
        .set('Authorization', `Bearer ${wrongUserAccessToken}`)
        .send({
          title: 'Unauthorized update',
        })
        .expect(403);
    });

    it('PATCH /trips/:tripId/itinerary/:activityId - should return 404 for nonexistent activity', async () => {
      await request(app.getHttpServer())
        .patch(`/trips/${tripId}/itinerary/nonexistent-activity-id`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: 'Updated activity',
        })
        .expect(404);
    });

    it('DELETE /trips/:tripId/itinerary/:activityId - should reject non-member', async () => {
      await request(app.getHttpServer())
        .delete(`/trips/${tripId}/itinerary/${activityId}`)
        .set('Authorization', `Bearer ${wrongUserAccessToken}`)
        .expect(403);
    });

    it('DELETE /trips/:tripId/itinerary/:activityId - should delete activity successfully', async () => {
      const response = await request(app.getHttpServer())
        .delete(`/trips/${tripId}/itinerary/${activityId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.message).toBe(
        'Activity deleted successfully',
      );
    });

    it('GET /trips/:tripId/itinerary/:activityId - should return 404 after deletion', async () => {
      await request(app.getHttpServer())
        .get(`/trips/${tripId}/itinerary/${activityId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });
  });


  // =========================
  // PROPOSALS
  // =========================

  describe('Proposals', () => {
    const proposalData = {
      title: 'Try Nasi Campur Bali',
      location: 'Denpasar, Bali',
      description: 'Explore local Balinese cuisine',
    };

    const secondProposalData = {
      title: 'Visit Tanah Lot',
      location: 'Tabanan, Bali',
      description: 'Watch the sunset at Tanah Lot',
    };

    it('POST /trips/:tripId/proposals - should reject unauthenticated request', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals`)
        .send(proposalData)
        .expect(401);
    });

    it('POST /trips/:tripId/proposals - should reject non-member', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals`)
        .set('Authorization', `Bearer ${wrongUserAccessToken}`)
        .send(proposalData)
        .expect(403);
    });

    it('POST /trips/:tripId/proposals - should reject invalid input', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          title: '',
          location: '',
          description: '',
        })
        .expect(400);
    });

    it('POST /trips/:tripId/proposals - should create proposal as a member', async () => {
      const response = await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals`)
        .set('Authorization', `Bearer ${inviteeAccessToken}`)
        .send(proposalData)
        .expect(201);

      expect(response.body.message).toBe(
        'Proposal created successfully',
      );
      expect(response.body.proposal.id).toBeDefined();
      expect(response.body.proposal.title).toBe(proposalData.title);
      expect(response.body.proposal.status).toBe('PENDING');

      proposalId = response.body.proposal.id;
    });

    it('POST /trips/:tripId/proposals - should create another proposal', async () => {
      const response = await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send(secondProposalData)
        .expect(201);

      expect(response.body.proposal.status).toBe('PENDING');

      rejectedProposalId = response.body.proposal.id;
    });

    it('GET /trips/:tripId/proposals - should return proposals for a member', async () => {
      const response = await request(app.getHttpServer())
        .get(`/trips/${tripId}/proposals`)
        .set('Authorization', `Bearer ${inviteeAccessToken}`)
        .expect(200);

      expect(response.body.message).toBe(
        'Proposals retrieved successfully',
      );
      expect(response.body.proposals).toBeInstanceOf(Array);
      expect(
        response.body.proposals.some(
          (proposal) => proposal.id === proposalId,
        ),
      ).toBe(true);
    });

    it('GET /trips/:tripId/proposals - should reject non-member', async () => {
      await request(app.getHttpServer())
        .get(`/trips/${tripId}/proposals`)
        .set('Authorization', `Bearer ${wrongUserAccessToken}`)
        .expect(403);
    });

    it('GET /trips/:tripId/proposals - should support search and pagination', async () => {
      const response = await request(app.getHttpServer())
        .get(`/trips/${tripId}/proposals`)
        .query({
          search: 'Nasi Campur',
          page: 1,
          limit: 5,
          sortBy: 'title',
          order: 'asc',
        })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.proposals).toHaveLength(1);
      expect(response.body.proposals[0].id).toBe(proposalId);
      expect(response.body.pagination.limit).toBe(5);
      expect(response.body.pagination.page).toBe(1);
    });

    it('GET /trips/:tripId/proposals - should filter by status', async () => {
      const response = await request(app.getHttpServer())
        .get(`/trips/${tripId}/proposals`)
        .query({ status: 'PENDING' })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.proposals.length).toBeGreaterThanOrEqual(2);
      expect(
        response.body.proposals.every(
          (proposal) => proposal.status === 'PENDING',
        ),
      ).toBe(true);
    });

    it('GET /trips/:tripId/proposals - should reject invalid pagination', async () => {
      await request(app.getHttpServer())
        .get(`/trips/${tripId}/proposals`)
        .query({ page: 0 })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });

    it('GET /trips/:tripId/proposals - should reject invalid sort field', async () => {
      await request(app.getHttpServer())
        .get(`/trips/${tripId}/proposals`)
        .query({ sortBy: 'invalidField' })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });

    it('GET /trips/:tripId/proposals - should reject invalid status', async () => {
      await request(app.getHttpServer())
        .get(`/trips/${tripId}/proposals`)
        .query({ status: 'INVALID' })
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(400);
    });

    it('GET /trips/:tripId/proposals/:proposalId - should return proposal details', async () => {
      const response = await request(app.getHttpServer())
        .get(`/trips/${tripId}/proposals/${proposalId}`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(200);

      expect(response.body.message).toBe(
        'Proposal retrieved successfully',
      );
      expect(response.body.proposal.id).toBe(proposalId);
      expect(response.body.proposal.title).toBe(proposalData.title);
    });

    it('GET /trips/:tripId/proposals/:proposalId - should reject non-member', async () => {
      await request(app.getHttpServer())
        .get(`/trips/${tripId}/proposals/${proposalId}`)
        .set('Authorization', `Bearer ${wrongUserAccessToken}`)
        .expect(403);
    });

    it('GET /trips/:tripId/proposals/:proposalId - should return 404 for nonexistent proposal', async () => {
      await request(app.getHttpServer())
        .get(`/trips/${tripId}/proposals/nonexistent-proposal-id`)
        .set('Authorization', `Bearer ${accessToken}`)
        .expect(404);
    });

    it('POST /trips/:tripId/proposals/:proposalId/vote - should reject unauthenticated request', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals/${proposalId}/vote`)
        .send({ choice: 'YES' })
        .expect(401);
    });

    it('POST /trips/:tripId/proposals/:proposalId/vote - should reject non-member', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals/${proposalId}/vote`)
        .set('Authorization', `Bearer ${wrongUserAccessToken}`)
        .send({ choice: 'YES' })
        .expect(403);
    });

    it('POST /trips/:tripId/proposals/:proposalId/vote - should reject invalid vote choice', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals/${proposalId}/vote`)
        .set('Authorization', `Bearer ${inviteeAccessToken}`)
        .send({ choice: 'MAYBE' })
        .expect(400);
    });

    it('POST /trips/:tripId/proposals/:proposalId/vote - should submit YES vote', async () => {
      const response = await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals/${proposalId}/vote`)
        .set('Authorization', `Bearer ${inviteeAccessToken}`)
        .send({ choice: 'YES' })
        .expect(201);

      expect(response.body.message).toBe(
        'Vote submitted successfully',
      );
      expect(response.body.vote.choice).toBe('YES');
      expect(response.body.vote.proposalId).toBe(proposalId);
    });

    it('POST /trips/:tripId/proposals/:proposalId/vote - should allow member to change vote', async () => {
      const response = await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals/${proposalId}/vote`)
        .set('Authorization', `Bearer ${inviteeAccessToken}`)
        .send({ choice: 'NO' })
        .expect(201);

      expect(response.body.vote.choice).toBe('NO');
    });

    it('POST /trips/:tripId/proposals/:proposalId/vote - should return 404 for nonexistent proposal', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals/nonexistent-proposal-id/vote`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ choice: 'YES' })
        .expect(404);
    });

    it('PATCH /trips/:tripId/proposals/:proposalId/decision - should reject decision by non-owner', async () => {
      await request(app.getHttpServer())
        .patch(`/trips/${tripId}/proposals/${proposalId}/decision`)
        .set('Authorization', `Bearer ${inviteeAccessToken}`)
        .send({ status: 'ACCEPTED' })
        .expect(403);
    });

    it('PATCH /trips/:tripId/proposals/:proposalId/decision - should reject invalid decision status', async () => {
      await request(app.getHttpServer())
        .patch(`/trips/${tripId}/proposals/${proposalId}/decision`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ status: 'PENDING' })
        .expect(400);
    });

    it('PATCH /trips/:tripId/proposals/:proposalId/decision - should accept proposal as owner', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/trips/${tripId}/proposals/${proposalId}/decision`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ status: 'ACCEPTED' })
        .expect(200);

      expect(response.body.message).toBe(
        'Proposal accepted successfully',
      );
      expect(response.body.proposal.status).toBe('ACCEPTED');
      expect(response.body.proposal.decidedById).toBeDefined();
      expect(response.body.proposal.decidedAt).toBeDefined();
    });

    it('PATCH /trips/:tripId/proposals/:proposalId/decision - should reject repeated decision', async () => {
      await request(app.getHttpServer())
        .patch(`/trips/${tripId}/proposals/${proposalId}/decision`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ status: 'REJECTED' })
        .expect(400);
    });

    it('PATCH /trips/:tripId/proposals/:proposalId/decision - should reject second proposal as owner', async () => {
      const response = await request(app.getHttpServer())
        .patch(`/trips/${tripId}/proposals/${rejectedProposalId}/decision`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ status: 'REJECTED' })
        .expect(200);

      expect(response.body.proposal.status).toBe('REJECTED');
    });

    it('POST /trips/:tripId/proposals/:proposalId/implement - should reject non-owner', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals/${proposalId}/implement`)
        .set('Authorization', `Bearer ${inviteeAccessToken}`)
        .send({
          startAt: '2027-01-12T09:00:00.000Z',
          endAt: '2027-01-12T11:00:00.000Z',
        })
        .expect(403);
    });

    it('POST /trips/:tripId/proposals/:proposalId/implement - should reject invalid input', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals/${proposalId}/implement`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          startAt: 'invalid-date',
          endAt: 'invalid-date',
        })
        .expect(400);
    });

    it('POST /trips/:tripId/proposals/:proposalId/implement - should reject invalid time range', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals/${proposalId}/implement`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          startAt: '2027-01-12T11:00:00.000Z',
          endAt: '2027-01-12T09:00:00.000Z',
        })
        .expect(400);
    });

    it('POST /trips/:tripId/proposals/:proposalId/implement - should implement accepted proposal', async () => {
      const response = await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals/${proposalId}/implement`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          startAt: '2027-01-12T09:00:00.000Z',
          endAt: '2027-01-12T11:00:00.000Z',
        })
        .expect(201);

      expect(response.body.message).toBe(
        'Proposal successfully implemented into itinerary',
      );
      expect(response.body.activity).toBeDefined();
      expect(response.body.activity.title).toBe(proposalData.title);
      expect(response.body.proposal.status).toBe('IMPLEMENTED');
    });

    it('POST /trips/:tripId/proposals/:proposalId/implement - should reject implementing proposal twice', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals/${proposalId}/implement`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          startAt: '2027-01-13T09:00:00.000Z',
          endAt: '2027-01-13T11:00:00.000Z',
        })
        .expect(400);
    });

    it('POST /trips/:tripId/proposals/:proposalId/implement - should reject rejected proposal', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals/${rejectedProposalId}/implement`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          startAt: '2027-01-13T09:00:00.000Z',
          endAt: '2027-01-13T11:00:00.000Z',
        })
        .expect(400);
    });

    it('POST /trips/:tripId/proposals/:proposalId/implement - should return 404 for nonexistent proposal', async () => {
      await request(app.getHttpServer())
        .post(`/trips/${tripId}/proposals/nonexistent-proposal-id/implement`)
        .set('Authorization', `Bearer ${accessToken}`)
        .send({
          startAt: '2027-01-13T09:00:00.000Z',
          endAt: '2027-01-13T11:00:00.000Z',
        })
        .expect(404);
    });
  });

});
