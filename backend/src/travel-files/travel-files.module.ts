import { Module } from '@nestjs/common';
import { TravelFilesController } from './travel-files.controller';
import { TravelFilesService } from './travel-files.service';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [TravelFilesController],
  providers: [TravelFilesService],
})
export class TravelFilesModule {}