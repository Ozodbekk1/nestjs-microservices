import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { QdrantClient } from '@qdrant/js-client-rest';
import {
  PATTERNS,
  SERVICES,
  type DocumentChunkedPayload,
  type DocumentEventPayload,
  type DocumentSearchPayload,
  type DocumentSearchResult,
} from '@repo/shared';
import { createHash } from 'crypto';
import { hostname } from 'os';
import { performance } from 'perf_hooks';

const DEFAULT_QDRANT_URL = 'http://localhost:6333';
const COLLECTION_NAME = process.env.QDRANT_COLLECTION ?? 'documents';
const EMBEDDING_MODEL =
  process.env.EMBEDDING_MODEL ?? 'Xenova/all-MiniLM-L6-v2';
const VECTOR_SIZE = 384; // Xenova/all-MiniLM-L6-v2 output size
const INSTANCE_ID = hostname();

type FeatureExtractor = (
  text: string,
  options: { pooling: 'mean'; normalize: boolean },
) => Promise<{ data: Float32Array }>;

@Injectable()
export class AppService implements OnModuleInit {
  private readonly logger = new Logger(AppService.name);
  private readonly qdrant: QdrantClient;
  private extractorPromise: Promise<FeatureExtractor> | null = null;

  constructor(
    @Inject(SERVICES.NOTIFICATIONS)
    private readonly notificationsClient: ClientProxy,
  ) {
    const qdrantUrl = process.env.QDRANT_URL ?? DEFAULT_QDRANT_URL;
    this.qdrant = new QdrantClient({ url: qdrantUrl });
  }

  async onModuleInit(): Promise<void> {
    await this.ensureCollection();
  }

  async embedAndStore(payload: DocumentChunkedPayload): Promise<number> {
    const totalStart = performance.now();

    const collectionStart = performance.now();
    await this.ensureCollection();
    const collectionMs = (performance.now() - collectionStart).toFixed(1);

    const embedStart = performance.now();
    const points = await Promise.all(
      payload.chunks.map(async (chunk) => {
        const vector = await this.embedText(chunk.text);
        return {
          id: this.deterministicUuid(`${payload.documentId}:${chunk.index}`),
          vector,
          payload: {
            documentId: payload.documentId,
            fileName: payload.fileName,
            chunkIndex: chunk.index,
            text: chunk.text,
          },
        };
      }),
    );
    const embedDuration = performance.now() - embedStart;
    const embedMs = embedDuration.toFixed(1);
    const avgPerChunkMs =
      points.length > 0 ? (embedDuration / points.length).toFixed(1) : '0.0';

    const saveStart = performance.now();
    await this.qdrant.upsert(COLLECTION_NAME, {
      wait: true,
      points,
    });
    const saveMs = (performance.now() - saveStart).toFixed(1);

    const readyEvent: DocumentEventPayload = {
      documentId: payload.documentId,
      status: 'READY',
      message: `Stored ${points.length} embedded chunks in Qdrant (${EMBEDDING_MODEL})`,
      chunkCount: points.length,
      timestamp: new Date().toISOString(),
    };
    this.notificationsClient.emit(PATTERNS.DOCUMENT_READY, readyEvent);

    const totalMs = (performance.now() - totalStart).toFixed(1);
    this.logger.log(
      `[PERF][EMBED][DONE] instance=${INSTANCE_ID} doc=${payload.documentId} file="${payload.fileName}" chunks=${points.length} collectionMs=${collectionMs} embedMs=${embedMs} avgPerChunkMs=${avgPerChunkMs} qdrantSaveMs=${saveMs} totalMs=${totalMs}`,
    );

    return points.length;
  }

  async search(
    payload: DocumentSearchPayload,
  ): Promise<DocumentSearchResult[]> {
    const totalStart = performance.now();
    await this.ensureCollection();

    const embedStart = performance.now();
    const queryVector = await this.embedText(payload.query);
    const embedMs = (performance.now() - embedStart).toFixed(1);

    const limit = Math.min(Math.max(payload.topK ?? 5, 1), 20);

    const queryStart = performance.now();
    const response = await this.qdrant.query(COLLECTION_NAME, {
      query: queryVector,
      limit,
      with_payload: true,
    });
    const qdrantQueryMs = (performance.now() - queryStart).toFixed(1);
    const totalMs = (performance.now() - totalStart).toFixed(1);

    this.logger.log(
      `[PERF][SEARCH][DONE] instance=${INSTANCE_ID} topK=${limit} hits=${response.points.length} embedMs=${embedMs} qdrantQueryMs=${qdrantQueryMs} totalMs=${totalMs}`,
    );

    return response.points.map((hit) => {
      const data = (hit.payload ?? {}) as Record<string, unknown>;
      return {
        score: hit.score,
        documentId: String(data.documentId ?? ''),
        fileName: String(data.fileName ?? ''),
        chunkIndex: Number(data.chunkIndex ?? 0),
        text: String(data.text ?? ''),
      };
    });
  }

  emitFailure(documentId: string, errorMessage: string): void {
    const failedEvent: DocumentEventPayload = {
      documentId,
      status: 'FAILED',
      message: errorMessage,
      timestamp: new Date().toISOString(),
    };
    this.notificationsClient.emit(PATTERNS.DOCUMENT_FAILED, failedEvent);
  }

  private async ensureCollection(): Promise<void> {
    try {
      const collections = await this.qdrant.getCollections();
      const exists = collections.collections.some(
        (collection) => collection.name === COLLECTION_NAME,
      );

      if (!exists) {
        await this.qdrant.createCollection(COLLECTION_NAME, {
          vectors: {
            size: VECTOR_SIZE,
            distance: 'Cosine',
          },
        });
        this.logger.log(
          `Created Qdrant collection "${COLLECTION_NAME}" (size=${VECTOR_SIZE}, distance=Cosine)`,
        );
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.warn(`Qdrant collection check deferred: ${message}`);
    }
  }

  private async embedText(text: string): Promise<number[]> {
    const extractor = await this.getExtractor();
    const output = await extractor(text, {
      pooling: 'mean',
      normalize: true,
    });
    return Array.from(output.data);
  }

  private getExtractor(): Promise<FeatureExtractor> {
    if (!this.extractorPromise) {
      const loadStart = performance.now();
      this.logger.log(
        `[PERF][MODEL][START] instance=${INSTANCE_ID} model=${EMBEDDING_MODEL}`,
      );
      // Use dynamic import so CommonJS NestJS can load ESM @huggingface/transformers cleanly
      this.extractorPromise = (async () => {
        const { pipeline } = await (Function(
          'return import("@huggingface/transformers")',
        )() as Promise<typeof import('@huggingface/transformers')>);
        const pipe = await pipeline('feature-extraction', EMBEDDING_MODEL);
        const modelLoadMs = (performance.now() - loadStart).toFixed(1);
        this.logger.log(
          `[PERF][MODEL][READY] instance=${INSTANCE_ID} model=${EMBEDDING_MODEL} modelLoadMs=${modelLoadMs}`,
        );
        return pipe as unknown as FeatureExtractor;
      })();
    }

    return this.extractorPromise;
  }

  /**
   * Generates a deterministic UUIDv5-shaped string so duplicate/retried
   * chunk deliveries overwrite the exact same point in Qdrant (idempotent).
   */
  private deterministicUuid(input: string): string {
    const hex = createHash('sha256').update(input).digest('hex');
    return [
      hex.slice(0, 8),
      hex.slice(8, 12),
      `4${hex.slice(13, 16)}`,
      `a${hex.slice(17, 20)}`,
      hex.slice(20, 32),
    ].join('-');
  }
}
