import { Test, TestingModule } from '@nestjs/testing';
import { ExtractContentController } from './extract-content.controller';
import { ExtractContentService } from './extract-content.service';

describe('ExtractContentController', () => {
  let controller: ExtractContentController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ExtractContentController],
      providers: [ExtractContentService],
    }).compile();

    controller = module.get<ExtractContentController>(ExtractContentController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
