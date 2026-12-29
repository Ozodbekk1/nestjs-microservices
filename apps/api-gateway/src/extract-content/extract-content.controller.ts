import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { ExtractContentService } from './extract-content.service';
import { CreateExtractContentDto } from './dto/create-extract-content.dto';
import { UpdateExtractContentDto } from './dto/update-extract-content.dto';

@Controller()
export class ExtractContentController {
  constructor(private readonly extractContentService: ExtractContentService) {}

  @MessagePattern('createExtractContent')
  create(@Payload() createExtractContentDto: CreateExtractContentDto) {
    return this.extractContentService.create(createExtractContentDto);
  }

  @MessagePattern('findAllExtractContent')
  findAll() {
    return this.extractContentService.findAll();
  }

  @MessagePattern('findOneExtractContent')
  findOne(@Payload() id: number) {
    return this.extractContentService.findOne(id);
  }

  @MessagePattern('updateExtractContent')
  update(@Payload() updateExtractContentDto: UpdateExtractContentDto) {
    return this.extractContentService.update(updateExtractContentDto.id, updateExtractContentDto);
  }

  @MessagePattern('removeExtractContent')
  remove(@Payload() id: number) {
    return this.extractContentService.remove(id);
  }
}
