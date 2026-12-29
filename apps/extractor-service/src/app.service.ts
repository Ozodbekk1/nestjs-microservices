import { Inject, Injectable, Logger } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
  PATTERNS,
  SERVICES,
  type DocumentChunk,
  type DocumentChunkedPayload,
  type DocumentEventPayload,
  type DocumentUploadedPayload,
} from '@repo/shared';
import { readFile } from 'fs/promises';
import { hostname } from 'os';
import { extname } from 'path';
import { performance } from 'perf_hooks';
import * as mammoth from 'mammoth';
import pdfParse from 'pdf-parse';
import { lastValueFrom } from 'rxjs';

const CHUNK_SIZE = 500;
const CHUNK_OVERLAP = 100;
const INSTANCE_ID = hostname();

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  constructor(
    @Inject(SERVICES.EMBEDDING) private readonly embeddingClient: ClientProxy,
    @Inject(SERVICES.NOTIFICATIONS)
    private readonly notificationsClient: ClientProxy,
  ) {}

  async processDocument(payload: DocumentUploadedPayload): Promise<number> {
    const totalStart = performance.now();

    this.emitStatus({
      documentId: payload.documentId,
      status: 'EXTRACTING',
      message: `Extracting text from ${payload.fileName}`,
      timestamp: new Date().toISOString(),
    });

    const extractStart = performance.now();
    const text = await this.extractText(payload.filePath, payload.fileName);
    const cleaned = text.replace(/\s+/g, ' ').trim();
    const extractMs = (performance.now() - extractStart).toFixed(1);

    if (!cleaned) {
      throw new Error(`No readable text extracted from ${payload.fileName}`);
    }

    const chunkStart = performance.now();
    const chunks = this.chunkText(cleaned, CHUNK_SIZE, CHUNK_OVERLAP);
    const chunkMs = (performance.now() - chunkStart).toFixed(1);

    const chunkedPayload: DocumentChunkedPayload = {
      documentId: payload.documentId,
      fileName: payload.fileName,
      chunks,
    };

    const enqueueStart = performance.now();
    await lastValueFrom(
      this.embeddingClient.emit(PATTERNS.DOCUMENT_CHUNKED, chunkedPayload),
    );
    const enqueueMs = (performance.now() - enqueueStart).toFixed(1);

    this.emitStatus({
      documentId: payload.documentId,
      status: 'EMBEDDING',
      message: `Extracted ${chunks.length} chunks, queued for embedding`,
      chunkCount: chunks.length,
      timestamp: new Date().toISOString(),
    });

    const totalMs = (performance.now() - totalStart).toFixed(1);
    this.logger.log(
      `[PERF][EXTRACT][DONE] instance=${INSTANCE_ID} doc=${payload.documentId} file="${payload.fileName}" chars=${cleaned.length} chunks=${chunks.length} extractMs=${extractMs} chunkMs=${chunkMs} enqueueMs=${enqueueMs} totalMs=${totalMs}`,
    );

    return chunks.length;
  }

  emitFailure(documentId: string, errorMessage: string): void {
    const event: DocumentEventPayload = {
      documentId,
      status: 'FAILED',
      message: errorMessage,
      timestamp: new Date().toISOString(),
    };
    this.notificationsClient.emit(PATTERNS.DOCUMENT_FAILED, event);
  }

  private emitStatus(event: DocumentEventPayload): void {
    this.notificationsClient.emit(PATTERNS.DOCUMENT_STATUS_UPDATED, event);
  }

  private async extractText(
    filePath: string,
    fileName: string,
  ): Promise<string> {
    const ext = extname(fileName).toLowerCase();
    const buffer = await readFile(filePath);

    switch (ext) {
      case '.pdf': {
        const result = await pdfParse(buffer);
        return result.text;
      }
      case '.docx': {
        const result = await mammoth.extractRawText({ buffer });
        return result.value;
      }
      case '.txt':
      case '.md':
        return buffer.toString('utf-8');
      default:
        throw new Error(`Unsupported file extension: ${ext}`);
    }
  }

  private chunkText(
    text: string,
    chunkSize: number,
    overlap: number,
  ): DocumentChunk[] {
    const chunks: DocumentChunk[] = [];
    let start = 0;
    let index = 0;

    while (start < text.length) {
      const end = Math.min(start + chunkSize, text.length);
      const slice = text.slice(start, end).trim();

      if (slice.length > 0) {
        chunks.push({ index, text: slice });
        index += 1;
      }

      if (end >= text.length) {
        break;
      }

      start = Math.max(end - overlap, start + 1);
    }

    return chunks;
  }
}
