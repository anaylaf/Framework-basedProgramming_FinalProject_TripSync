
import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { unlink } from 'fs/promises';
import { TravelFilesService } from './travel-files.service';
import { PrismaService } from '../prisma/prisma.service';

jest.mock('fs/promises', () => ({
  unlink: jest.fn(),
}));

describe('TravelFilesService', () => {
  let service: TravelFilesService;

  const prisma = {
    tripMember: {
      findFirst: jest.fn(),
    },
    travelFile: {
      create: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TravelFilesService,
        { provide: PrismaService, useValue: prisma },
      ],
    }).compile();

    service = module.get<TravelFilesService>(TravelFilesService);
  });

  describe('upload', () => {
    const file = {
      filename: 'document-123.pdf',
      originalname: 'travel-plan.pdf',
      mimetype: 'application/pdf',
      size: 1024,
      path: './uploads/document-123.pdf',
    };

    it('should save uploaded file metadata for a trip member', async () => {
      prisma.tripMember.findFirst.mockResolvedValue({
        userId: 'user-1',
        tripId: 'trip-1',
      });

      const savedFile = {
        id: 'file-1',
        tripId: 'trip-1',
        uploadedById: 'user-1',
        ...file,
      };

      prisma.travelFile.create.mockResolvedValue(savedFile);

      const result = await service.upload(
        'user-1',
        'trip-1',
        file,
      );

      expect(prisma.travelFile.create).toHaveBeenCalledWith({
        data: {
          tripId: 'trip-1',
          uploadedById: 'user-1',
          fileName: file.filename,
          originalName: file.originalname,
          mimeType: file.mimetype,
          sizeBytes: file.size,
          storagePath: file.path,
        },
      });

      expect(result).toEqual({
        message: 'File uploaded successfully',
        file: savedFile,
      });
    });

    it('should reject a user who is not a trip member', async () => {
      prisma.tripMember.findFirst.mockResolvedValue(null);

      await expect(
        service.upload('user-1', 'trip-1', file),
      ).rejects.toThrow(ForbiddenException);

      expect(prisma.travelFile.create).not.toHaveBeenCalled();
    });

    it('should reject when no file is provided', async () => {
      prisma.tripMember.findFirst.mockResolvedValue({
        userId: 'user-1',
        tripId: 'trip-1',
      });

      await expect(
        service.upload('user-1', 'trip-1', null as any),
      ).rejects.toThrow(BadRequestException);

      expect(prisma.travelFile.create).not.toHaveBeenCalled();
    });
  });

  describe('findAll', () => {
    it('should return files belonging to the trip', async () => {
      prisma.tripMember.findFirst.mockResolvedValue({
        userId: 'user-1',
        tripId: 'trip-1',
      });

      const files = [
        {
          id: 'file-1',
          originalName: 'travel-plan.pdf',
        },
      ];

      prisma.travelFile.findMany.mockResolvedValue(files);

      const result = await service.findAll('user-1', 'trip-1');

      expect(prisma.travelFile.findMany).toHaveBeenCalledWith({
        where: { tripId: 'trip-1' },
        include: {
          uploadedBy: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      });

      expect(result).toEqual({
        message: 'Travel files retrieved successfully',
        files,
      });
    });

    it('should reject a user who is not a trip member', async () => {
      prisma.tripMember.findFirst.mockResolvedValue(null);

      await expect(
        service.findAll('user-1', 'trip-1'),
      ).rejects.toThrow(ForbiddenException);

      expect(prisma.travelFile.findMany).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    const file = {
      id: 'file-1',
      tripId: 'trip-1',
      storagePath: './uploads/document-123.pdf',
    };

    beforeEach(() => {
      prisma.tripMember.findFirst.mockResolvedValue({
        userId: 'user-1',
        tripId: 'trip-1',
      });

      prisma.travelFile.findFirst.mockResolvedValue(file);
      (unlink as jest.Mock).mockResolvedValue(undefined);
      prisma.travelFile.delete.mockResolvedValue(file);
    });

    it('should delete the physical file and database record', async () => {
      const result = await service.remove(
        'user-1',
        'trip-1',
        'file-1',
      );

      expect(unlink).toHaveBeenCalledWith(file.storagePath);
      expect(prisma.travelFile.delete).toHaveBeenCalledWith({
        where: { id: 'file-1' },
      });

      expect(result).toEqual({
        message: 'File deleted successfully',
      });
    });

    it('should reject a user who is not a trip member', async () => {
      prisma.tripMember.findFirst.mockResolvedValue(null);

      await expect(
        service.remove('user-1', 'trip-1', 'file-1'),
      ).rejects.toThrow(ForbiddenException);

      expect(prisma.travelFile.findFirst).not.toHaveBeenCalled();
      expect(unlink).not.toHaveBeenCalled();
    });

    it('should throw when the file does not exist', async () => {
      prisma.travelFile.findFirst.mockResolvedValue(null);

      await expect(
        service.remove('user-1', 'trip-1', 'missing'),
      ).rejects.toThrow(NotFoundException);

      expect(unlink).not.toHaveBeenCalled();
    });

    it('should still delete the database record when the physical file is already missing', async () => {
      const error = Object.assign(
        new Error('File not found'),
        { code: 'ENOENT' },
      );

      (unlink as jest.Mock).mockRejectedValue(error);

      const result = await service.remove(
        'user-1',
        'trip-1',
        'file-1',
      );

      expect(prisma.travelFile.delete).toHaveBeenCalledWith({
        where: { id: 'file-1' },
      });

      expect(result.message).toBe('File deleted successfully');
    });

    it('should propagate unexpected file deletion errors', async () => {
      (unlink as jest.Mock).mockRejectedValue(
        new Error('Permission denied'),
      );

      await expect(
        service.remove('user-1', 'trip-1', 'file-1'),
      ).rejects.toThrow('Permission denied');

      expect(prisma.travelFile.delete).not.toHaveBeenCalled();
    });
  });
});
