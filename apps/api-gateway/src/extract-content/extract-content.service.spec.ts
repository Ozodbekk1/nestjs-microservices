import { Test, TestingModule } from '@nestjs/testing';
import { ExtractContentService } from './extract-content.service';

describe('ExtractContentService', () => {
  let service: ExtractContentService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ExtractContentService],
    }).compile();

    service = module.get<ExtractContentService>(ExtractContentService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
