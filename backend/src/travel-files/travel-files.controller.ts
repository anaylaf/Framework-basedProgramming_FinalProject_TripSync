
import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Request,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  BadRequestException,
  StreamableFile,
  NotFoundException,
} from '@nestjs/common';

import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { TravelFilesService } from './travel-files.service';
import { createReadStream } from 'fs';
import { access } from 'fs/promises';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
  };
}

@Controller('trips/:tripId/files')
@UseGuards(JwtAuthGuard)
export class TravelFilesController {
  constructor(
    private readonly travelFilesService: TravelFilesService,
  ) {}

  @Post()
  @UseInterceptors(
    FileInterceptor('file', {
      dest: './uploads',
      limits: {
        fileSize: 10 * 1024 * 1024,
      },
      fileFilter: (req, file, callback) => {
        const allowedMimeTypes = [
          'application/pdf',
          'image/jpeg',
          'image/png',
          'application/msword',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        ];

        if (allowedMimeTypes.includes(file.mimetype)) {
          callback(null, true);
        } else {
          callback(
            new BadRequestException('File type not allowed'),
            false,
          );
        }
      },
    }),
  )
  upload(
    @Request() req: AuthenticatedRequest,
    @Param('tripId') tripId: string,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({
            maxSize: 10 * 1024 * 1024,
          }),
        ],
      }),
    )
    file: {
      filename: string;
      originalname: string;
      mimetype: string;
      size: number;
      path: string;
    },
  ) {
    return this.travelFilesService.upload(
      req.user.userId,
      tripId,
      file,
    );
  }

  @Get()
  findAll(
    @Request() req: AuthenticatedRequest,
    @Param('tripId') tripId: string,
  ) {
    return this.travelFilesService.findAll(
      req.user.userId,
      tripId,
    );
  }

  // View or preview a file
  @Get(':fileId/view')
  async view(
    @Request() req: AuthenticatedRequest,
    @Param('tripId') tripId: string,
    @Param('fileId') fileId: string,
  ) {
    const file = await this.travelFilesService.getFileForView(
      req.user.userId,
      tripId,
      fileId,
    );

    try {
      await access(file.storagePath);
    } catch {
      throw new NotFoundException('Physical file not found');
    }

    const stream = createReadStream(file.storagePath);

    return new StreamableFile(stream, {
      type: file.mimeType,
      disposition: `inline; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
      length: file.sizeBytes,
    });
  }

  @Delete(':fileId')
  remove(
    @Request() req: AuthenticatedRequest,
    @Param('tripId') tripId: string,
    @Param('fileId') fileId: string,
  ) {
    return this.travelFilesService.remove(
      req.user.userId,
      tripId,
      fileId,
    );
  }
}
