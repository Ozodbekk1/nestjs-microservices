import { Test, TestingModule } from '@nestjs/testing';
import type { Order } from '@repo/shared';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  it('should store and return orders', () => {
    const order: Order = {
      id: 'order-1',
      product: 'Laptop',
      quantity: 1,
      price: 1200,
      createdAt: '2026-01-01T00:00:00.000Z',
    };

    appController.handleOrderCreated(order);

    expect(appController.handleGetOrders()).toEqual([order]);
  });

  it('should reply to send_demo messages', () => {
    const reply = appController.handleSendDemo({ message: 'hello' });

    expect(reply.service).toBe('orders-service');
    expect(reply.received).toEqual({ message: 'hello' });
    expect(typeof reply.timestamp).toBe('string');
  });
});
