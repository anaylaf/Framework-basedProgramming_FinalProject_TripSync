
import { TravelFilesController } from './travel-files.controller';
import { TravelFilesService } from './travel-files.service';

describe('TravelFilesController', () => {
  let controller: TravelFilesController;

  const travelFilesService = {
    upload: jest.fn(),
    findAll: jest.fn(),
    remove: jest.fn(),
  };

  const req = {
    user: { userId: 'user-1' },
  } as any;

  beforeEach(() => {
    jest.clearAllMocks();

    controller = new TravelFilesController(
      travelFilesService as unknown as TravelFilesService,
    );
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should delegate upload to the service', async () => {
    const file = {
      filename: 'document-123.pdf',
      originalname: 'travel-plan.pdf',
      mimetype: 'application/pdf',
      size: 1024,
      path: './uploads/document-123.pdf',
    };

    travelFilesService.upload.mockResolvedValue({});

    await controller.upload(req, 'trip-1', file);

    expect(travelFilesService.upload).toHaveBeenCalledWith(
      'user-1',
      'trip-1',
      file,
    );
  });

  it('should delegate findAll to the service', async () => {
    travelFilesService.findAll.mockResolvedValue({});

    await controller.findAll(req, 'trip-1');

    expect(travelFilesService.findAll).toHaveBeenCalledWith(
      'user-1',
      'trip-1',
    );
  });

  it('should delegate remove to the service', async () => {
    travelFilesService.remove.mockResolvedValue({});

    await controller.remove(req, 'trip-1', 'file-1');

    expect(travelFilesService.remove).toHaveBeenCalledWith(
      'user-1',
      'trip-1',
      'file-1',
    );
  });
});
