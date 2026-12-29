import { Controller, Logger } from '@nestjs/common';
import {
  Ctx,
  EventPattern,
  MessagePattern,
  Payload,
  RmqContext,
} from '@nestjs/microservices';
import {
  PATTERNS,
  type DocumentChunkedPayload,
  type DocumentSearchPayload,
  type DocumentSearchResult,
} from '@repo/shared';
import type { Channel, ConsumeMessage } from 'amqplib';
import { hostname } from 'os';
import { performance } from 'perf_hooks';
import { AppService } from './app.service';

const MAX_RETRIES = 3;
const INSTANCE_ID = hostname();

@Controller()
export class AppController {
  private readonly logger = new Logger(AppController.name);

  constructor(private readonly appService: AppService) {}

  @EventPattern(PATTERNS.DOCUMENT_CHUNKED)
  async handleDocumentChunked(
    @Payload() data: DocumentChunkedPayload,
    @Ctx() context: RmqContext,
  ): Promise<void> {
    const channel = context.getChannelRef() as Channel;
    const message = context.getMessage() as ConsumeMessage;
    const headers = message.properties.headers ?? {};
    const retryCount = Number(headers['x-retry-count'] ?? 0);

    const attempt = retryCount + 1;
    const start = performance.now();
    this.logger.log(
      `[PERF][EMBED][START] instance=${INSTANCE_ID} doc=${data.documentId} file="${data.fileName}" chunks=${data.chunks.length} attempt=${attempt}/${MAX_RETRIES}`,
    );

    try {
      await this.appService.embedAndStore(data);
      channel.ack(message);
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      const totalMs = (performance.now() - start).toFixed(1);
      this.logger.error(
        `[PERF][EMBED][FAIL] instance=${INSTANCE_ID} doc=${data.documentId} attempt=${attempt}/${MAX_RETRIES} totalMs=${totalMs} error="${errorMessage}"`,
      );

      if (retryCount + 1 < MAX_RETRIES) {
        channel.sendToQueue(message.fields.routingKey, message.content, {
          ...message.properties,
          persistent: true,
          headers: {
            ...headers,
            'x-retry-count': retryCount + 1,
          },
        });
        channel.ack(message);
      } else {
        this.appService.emitFailure(data.documentId, errorMessage);
        // Reject without requeue -> routed to DLQ via x-dead-letter-exchange
        channel.nack(message, false, false);
      }
    }
  }

  @MessagePattern(PATTERNS.DOCUMENT_SEARCH)
  async handleDocumentSearch(
    @Payload() data: DocumentSearchPayload,
    @Ctx() context: RmqContext,
  ): Promise<DocumentSearchResult[]> {
    const channel = context.getChannelRef() as Channel;
    const message = context.getMessage() as ConsumeMessage;

    try {
      return await this.appService.search(data);
    } finally {
      channel.ack(message);
    }
  }
}
