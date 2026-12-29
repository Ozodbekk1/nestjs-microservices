import { Body, Controller, Get, Inject, Post } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
  PATTERNS,
  SERVICES,
  type CreateOrderPayload,
  type Order,
  type SendDemoResponse,
} from '@repo/shared';
import { randomUUID } from 'crypto';
import { lastValueFrom, timeout } from 'rxjs';
import { AppService } from './app.service';

const RPC_TIMEOUT_MS = 5000;

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    @Inject(SERVICES.ORDERS) private readonly ordersClient: ClientProxy,
    @Inject(SERVICES.NOTIFICATIONS)
    private readonly notificationsClient: ClientProxy,
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Post('create-order')
  createOrder(@Body() body: CreateOrderPayload) {
    const order: Order = {
      id: randomUUID(),
      product: body?.product ?? 'Sample Product',
      quantity: body?.quantity ?? 1,
      price: body?.price ?? 100,
      createdAt: new Date().toISOString(),
    };

    this.ordersClient.emit(PATTERNS.ORDER_CREATED, order);
    this.notificationsClient.emit(PATTERNS.ORDER_CREATED, order);

    return {
      message: 'Order created event emitted',
      order,
    };
  }

  @Get('get-order')
  async getOrders(): Promise<Order[]> {
    return lastValueFrom(
      this.ordersClient
        .send<Order[]>(PATTERNS.GET_ORDERS, {})
        .pipe(timeout(RPC_TIMEOUT_MS)),
    );
  }

  @Post('emit')
  emitEvent(@Body() body: Record<string, unknown>) {
    const payload = {
      ...body,
      emittedAt: new Date().toISOString(),
    };

    this.ordersClient.emit(PATTERNS.EMIT_DEMO, payload);
    this.notificationsClient.emit(PATTERNS.EMIT_DEMO, payload);

    return {
      pattern: 'emit',
      status: 'emitted',
      payload,
    };
  }

  @Post('send')
  async sendMessage(
    @Body() body: Record<string, unknown>,
  ): Promise<SendDemoResponse> {
    const payload = {
      ...body,
      sentAt: new Date().toISOString(),
    };

    return lastValueFrom(
      this.ordersClient
        .send<SendDemoResponse>(PATTERNS.SEND_DEMO, payload)
        .pipe(timeout(RPC_TIMEOUT_MS)),
    );
  }
}
