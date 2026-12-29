import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
  PATTERNS,
  SERVICES,
  type DocumentRecord,
  type DocumentSearchPayload,
  type DocumentSearchResult,
  type DocumentUploadedPayload,
} from '@repo/shared';
import { lastValueFrom, timeout } from 'rxjs';

const SEARCH_TIMEOUT_MS = 60_000; // allows initial Hugging Face model download/load

@Injectable()
export class DocumentsService {
  private readonly documents = new Map<string, DocumentRecord>();

  constructor(
    @Inject(SERVICES.EXTRACTOR) private readonly extractorClient: ClientProxy,
    @Inject(SERVICES.EMBEDDING) private readonly embeddingClient: ClientProxy,
  ) {}

  registerAndQueue(payload: DocumentUploadedPayload): DocumentRecord {
    const now = new Date().toISOString();
    const record: DocumentRecord = {
      documentId: payload.documentId,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      sizeBytes: payload.sizeBytes,
      status: 'QUEUED',
      uploadedAt: payload.uploadedAt,
      updatedAt: now,
    };

    this.documents.set(payload.documentId, record);
    this.extractorClient.emit(PATTERNS.DOCUMENT_UPLOADED, payload);
    return record;
  }

  listDocuments(): DocumentRecord[] {
    return Array.from(this.documents.values());
  }

  getDocumentStatus(documentId: string): DocumentRecord {
    const record = this.documents.get(documentId);
    if (!record) {
      throw new NotFoundException(`Document "${documentId}" not found`);
    }
    return record;
  }

  async search(
    payload: DocumentSearchPayload,
  ): Promise<DocumentSearchResult[]> {
    return lastValueFrom(
      this.embeddingClient
        .send<DocumentSearchResult[]>(PATTERNS.DOCUMENT_SEARCH, payload)
        .pipe(timeout(SEARCH_TIMEOUT_MS)),
    );
  }
}
