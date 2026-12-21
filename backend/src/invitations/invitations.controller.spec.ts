
import { InvitationsController } from './invitations.controller';
import { InvitationsService } from './invitations.service';

describe('InvitationsController', () => {
  let controller: InvitationsController;

  const invitationsService = {
    create: jest.fn(),
    accept: jest.fn(),
    decline: jest.fn(),
  };

  const req = {
    user: {
      userId: 'user-1',
      email: 'user@example.com',
    },
  } as any;

  beforeEach(() => {
    jest.clearAllMocks();

    controller = new InvitationsController(
      invitationsService as unknown as InvitationsService,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should delegate create to the service', async () => {
    const dto = {
      tripId: 'trip-1',
      email: 'member@example.com',
    };

    invitationsService.create.mockResolvedValue({});

    await controller.create(req, dto as any);

    expect(invitationsService.create).toHaveBeenCalledWith(
      'user-1',
      dto,
    );
  });

  it('should delegate accept to the service', async () => {
    const dto = { token: 'test-token' };
    invitationsService.accept.mockResolvedValue({});

    await controller.accept(req, dto as any);

    expect(invitationsService.accept).toHaveBeenCalledWith(
      'user-1',
      dto,
    );
  });

  it('should delegate decline to the service', async () => {
    const dto = { token: 'test-token' };
    invitationsService.decline.mockResolvedValue({});

    await controller.decline(req, dto as any);

    expect(invitationsService.decline).toHaveBeenCalledWith(
      'user-1',
      dto,
    );
  });
});
