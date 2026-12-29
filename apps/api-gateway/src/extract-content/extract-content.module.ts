import { Module } from '@nestjs/common';
import { ExtractContentService } from './extract-content.service';
import { ExtractContentController } from './extract-content.controller';

@Module({
  controllers: [ExtractContentController],
  providers: [ExtractContentService],
})
export class ExtractContentModule {}
