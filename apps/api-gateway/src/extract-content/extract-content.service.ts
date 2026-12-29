import { Injectable } from '@nestjs/common';
import { CreateExtractContentDto } from './dto/create-extract-content.dto';
import { UpdateExtractContentDto } from './dto/update-extract-content.dto';

@Injectable()
export class ExtractContentService {
  create(createExtractContentDto: CreateExtractContentDto) {
    return 'This action adds a new extractContent';
  }

  findAll() {
    return `This action returns all extractContent`;
  }

  findOne(id: number) {
    return `This action returns a #${id} extractContent`;
  }

  update(id: number, updateExtractContentDto: UpdateExtractContentDto) {
    return `This action updates a #${id} extractContent`;
  }

  remove(id: number) {
    return `This action removes a #${id} extractContent`;
  }
}
