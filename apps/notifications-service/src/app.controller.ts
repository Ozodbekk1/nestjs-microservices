import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import {
  PATTERNS,
  type DocumentEventPayload,
  type Order,
} from '@repo/shared';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @EventPattern(PATTERNS.ORDER_CREATED)
  handleOrderCreated(@Payload() data: Order): void {
    this.appService.notifyOrderCreated(data);
  }

  @EventPattern(PATTERNS.EMIT_DEMO)
  handleEmitDemo(@Payload() data: Record<string, unknown>): void {
    this.appService.notifyEmitDemo(data);
  }

  @EventPattern(PATTERNS.DOCUMENT_STATUS_UPDATED)
  handleDocumentStatus(@Payload() data: DocumentEventPayload): void {
    this.appService.notifyDocumentEvent(data);
  }

  @EventPattern(PATTERNS.DOCUMENT_READY)
  handleDocumentReady(@Payload() data: DocumentEventPayload): void {
    this.appService.notifyDocumentEvent(data);
  }

  @EventPattern(PATTERNS.DOCUMENT_FAILED)
  handleDocumentFailed(@Payload() data: DocumentEventPayload): void {
    this.appService.notifyDocumentEvent(data);
  }
}
