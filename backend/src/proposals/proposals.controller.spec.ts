
import { ProposalsController } from './proposals.controller';
import { ProposalsService } from './proposals.service';

describe('ProposalsController', () => {
  let controller: ProposalsController;

  const proposalsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    vote: jest.fn(),
    decide: jest.fn(),
    implement: jest.fn(),
  };

  const req = {
    user: { userId: 'user-1' },
  } as any;

  beforeEach(() => {
    jest.clearAllMocks();
    controller = new ProposalsController(
      proposalsService as unknown as ProposalsService,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should delegate create to the service', async () => {
    const dto = { title: 'Visit Gili Trawangan' };
    proposalsService.create.mockResolvedValue({});

    await controller.create(req, 'trip-1', dto as any);

    expect(proposalsService.create).toHaveBeenCalledWith(
      'user-1',
      'trip-1',
      dto,
    );
  });

  it('should delegate findAll to the service', async () => {
    const query = { search: 'Gili', page: '1' };
    proposalsService.findAll.mockResolvedValue({});

    await controller.findAll(req, 'trip-1', query);

    expect(proposalsService.findAll).toHaveBeenCalledWith(
      'user-1',
      'trip-1',
      query,
    );
  });

  it('should delegate findOne to the service', async () => {
    proposalsService.findOne.mockResolvedValue({});

    await controller.findOne(req, 'proposal-1');

    expect(proposalsService.findOne).toHaveBeenCalledWith(
      'user-1',
      'proposal-1',
    );
  });

  it('should delegate vote to the service', async () => {
    const dto = { choice: 'YES' };
    proposalsService.vote.mockResolvedValue({});

    await controller.vote(req, 'proposal-1', dto as any);

    expect(proposalsService.vote).toHaveBeenCalledWith(
      'user-1',
      'proposal-1',
      dto,
    );
  });

  it('should delegate decide to the service', async () => {
    const dto = { status: 'ACCEPTED' };
    proposalsService.decide.mockResolvedValue({});

    await controller.decide(req, 'proposal-1', dto as any);

    expect(proposalsService.decide).toHaveBeenCalledWith(
      'user-1',
      'proposal-1',
      dto,
    );
  });

  it('should delegate implement to the service', async () => {
    const dto = {
      startAt: '2027-01-10T09:00:00.000Z',
      endAt: '2027-01-10T12:00:00.000Z',
    };
    proposalsService.implement.mockResolvedValue({});

    await controller.implement(
      req,
      'trip-1',
      'proposal-1',
      dto as any,
    );

    expect(proposalsService.implement).toHaveBeenCalledWith(
      'user-1',
      'trip-1',
      'proposal-1',
      dto,
    );
  });
});
