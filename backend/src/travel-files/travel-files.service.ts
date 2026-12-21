
import {
  Injectable,
  ForbiddenException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { unlink } from 'fs/promises';

@Injectable()
export class TravelFilesService {
  constructor(private prisma: PrismaService) {}

  private async checkMembership(userId: string, tripId: string) {
    const membership = await this.prisma.tripMember.findFirst({
      where: { tripId, userId },
    });

    if (!membership) {
      throw new ForbiddenException(
        'You are not a member of this trip',
      );
    }
  }

  async upload(
    userId: string,
    tripId: string,
    file: {
      filename: string;
      originalname: string;
      mimetype: string;
      size: number;
      path: string;
    },
  ) {
    await this.checkMembership(userId, tripId);

    if (!file) {
      throw new BadRequestException('File is required');
    }

    const travelFile = await this.prisma.travelFile.create({
      data: {
        tripId,
        uploadedById: userId,
        fileName: file.filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        sizeBytes: file.size,
        storagePath: file.path,
      },
    });

    return {
      message: 'File uploaded successfully',
      file: travelFile,
    };
  }

  async findAll(userId: string, tripId: string) {
    await this.checkMembership(userId, tripId);

    const files = await this.prisma.travelFile.findMany({
        where: { tripId },
        include: {
            uploadedBy: {
            select: {
                id: true,
                name: true,
            },
            },
        },
        });

    return {
      message: 'Travel files retrieved successfully',
      files,
    };
  }

  async getFileForView(
    userId: string,
    tripId: string,
    fileId: string,
  ) {
    await this.checkMembership(userId, tripId);

    const file = await this.prisma.travelFile.findFirst({
      where: {
        id: fileId,
        tripId,
      },
    });

    if (!file) {
      throw new NotFoundException('File not found');
    }

    return file;
  }

  async remove(userId: string, tripId: string, fileId: string) {
    await this.checkMembership(userId, tripId);

    const file = await this.prisma.travelFile.findFirst({
      where: {
        id: fileId,
        tripId,
      },
    });

    if (!file) {
      throw new NotFoundException('File not found');
    }

    try {
      await unlink(file.storagePath);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
        throw error;
      }
    }

    await this.prisma.travelFile.delete({
      where: { id: fileId },
    });

    return {
      message: 'File deleted successfully',
    };
  }
}
