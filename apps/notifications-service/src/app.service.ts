import { Injectable, Logger } from '@nestjs/common';
import type { DocumentEventPayload, Order } from '@repo/shared';

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  notifyOrderCreated(order: Order): void {
    this.logger.log(
      `Notification received for order: ${JSON.stringify(order)}`,
    );
  }

  notifyEmitDemo(data: Record<string, unknown>): void {
    this.logger.log(`Notification emit received: ${JSON.stringify(data)}`);
  }

  notifyDocumentEvent(event: DocumentEventPayload): void {
    const suffix =
      event.chunkCount !== undefined ? ` (chunks=${event.chunkCount})` : '';
    const message = event.message ? ` — ${event.message}` : '';
    if (event.status === 'FAILED') {
      this.logger.error(
        `[DOC ${event.documentId}] ${event.status}${suffix}${message}`,
      );
      return;
    }
    this.logger.log(
      `[DOC ${event.documentId}] ${event.status}${suffix}${message}`,
    );
  }
}
