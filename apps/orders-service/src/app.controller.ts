import { Controller, Logger } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { PATTERNS, type Order, type SendDemoResponse } from '@repo/shared';
import { AppService } from './app.service';

@Controller()
export class AppController {
  private readonly logger = new Logger(AppController.name);

  constructor(private readonly appService: AppService) {}

  @EventPattern(PATTERNS.ORDER_CREATED)
  handleOrderCreated(@Payload() data: Order): void {
    this.logger.log(`Order received: ${JSON.stringify(data)}`);
    this.appService.createOrder(data);
  }

  @MessagePattern(PATTERNS.GET_ORDERS)
  handleGetOrders(): Order[] {
    this.logger.log('Get orders request received');
    return this.appService.getOrders();
  }

  @EventPattern(PATTERNS.EMIT_DEMO)
  handleEmitDemo(@Payload() data: Record<string, unknown>): void {
    this.logger.log(`Emit event received: ${JSON.stringify(data)}`);
  }

  @MessagePattern(PATTERNS.SEND_DEMO)
  handleSendDemo(@Payload() data: Record<string, unknown>): SendDemoResponse {
    this.logger.log(`Send message received: ${JSON.stringify(data)}`);
    return {
      service: 'orders-service',
      received: data,
      timestamp: new Date().toISOString(),
    };
  }
}
