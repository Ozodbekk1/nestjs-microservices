import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Param,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { DocumentSearchPayload } from '@repo/shared';
import { randomUUID } from 'crypto';
import { mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { hostname } from 'os';
import { extname, join, resolve } from 'path';
import { performance } from 'perf_hooks';
import { DocumentsService } from './documents.service';

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.docx', '.txt', '.md']);
const UPLOADS_DIR = resolve(process.env.UPLOADS_DIR ?? './uploads');
const INSTANCE_ID = hostname();

mkdirSync(UPLOADS_DIR, { recursive: true });

@Controller('documents')
export class DocumentsController {
  private readonly logger = new Logger(DocumentsController.name);

  constructor(private readonly documentsService: DocumentsService) {}

  @Post('upload')
  @HttpCode(HttpStatus.ACCEPTED)
  @UseInterceptors(
    FileInterceptor('file', {
      storage: diskStorage({
        destination: (_req, _file, cb) => {
          mkdirSync(UPLOADS_DIR, { recursive: true });
          cb(null, UPLOADS_DIR);
        },
        filename: (_req, file, cb) => {
          const ext = extname(file.originalname).toLowerCase();
          cb(null, `${randomUUID()}${ext}`);
        },
      }),
      fileFilter: (_req, file, cb) => {
        const ext = extname(file.originalname).toLowerCase();
        if (!ALLOWED_EXTENSIONS.has(ext)) {
          return cb(
            new BadRequestException(
              `Unsupported file type "${ext}". Allowed: .pdf, .docx, .txt, .md`,
            ),
            false,
          );
        }
        cb(null, true);
      },
      limits: {
        fileSize: 10 * 1024 * 1024, // 10 MB
      },
    }),
  )
  uploadDocument(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new BadRequestException(
        'Missing file field. Upload using multipart/form-data with field name "file".',
      );
    }

    const ext = extname(file.filename);
    const documentId = file.filename.slice(0, -ext.length);
    const filePath = join(UPLOADS_DIR, file.filename);

    const start = performance.now();
    const record = this.documentsService.registerAndQueue({
      documentId,
      fileName: file.originalname,
      filePath,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      uploadedAt: new Date().toISOString(),
    });
    const queueMs = (performance.now() - start).toFixed(1);

    this.logger.log(
      `[PERF][UPLOAD] instance=${INSTANCE_ID} doc=${documentId} file="${file.originalname}" bytes=${file.size} queueMs=${queueMs}`,
    );

    return {
      documentId: record.documentId,
      fileName: record.fileName,
      status: record.status,
    };
  }

  @Get()
  listDocuments() {
    return this.documentsService.listDocuments();
  }

  @Get(':id/status')
  getStatus(@Param('id') id: string) {
    return this.documentsService.getDocumentStatus(id);
  }

  @Post('search')
  async search(@Body() body: DocumentSearchPayload) {
    const query = body?.query?.trim();
    if (!query) {
      throw new BadRequestException('Field "query" is required.');
    }

    const start = performance.now();
    const results = await this.documentsService.search({
      query,
      topK: body.topK ?? 5,
    });
    const totalMs = (performance.now() - start).toFixed(1);

    this.logger.log(
      `[PERF][SEARCH] instance=${INSTANCE_ID} topK=${body.topK ?? 5} hits=${results.length} totalMs=${totalMs}`,
    );

    return {
      query,
      count: results.length,
      results,
    };
  }
}
