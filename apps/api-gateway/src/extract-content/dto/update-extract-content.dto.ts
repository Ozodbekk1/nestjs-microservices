import { PartialType } from '@nestjs/mapped-types';
import { CreateExtractContentDto } from './create-extract-content.dto';

export class UpdateExtractContentDto extends PartialType(CreateExtractContentDto) {
  id: number;
}
