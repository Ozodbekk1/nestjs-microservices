import { Test, TestingModule } from '@nestjs/testing';
import type { Order } from '@repo/shared';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;
  let appService: AppService;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
    appService = app.get<AppService>(AppService);
  });

  it('should forward order_created events to AppService', () => {
    const spy = jest
      .spyOn(appService, 'notifyOrderCreated')
      .mockImplementation();
    const order: Order = {
      id: 'order-1',
      product: 'Laptop',
      quantity: 1,
      price: 1200,
      createdAt: '2026-01-01T00:00:00.000Z',
    };

    appController.handleOrderCreated(order);

    expect(spy).toHaveBeenCalledWith(order);
  });

  it('should forward emit_demo events to AppService', () => {
    const spy = jest.spyOn(appService, 'notifyEmitDemo').mockImplementation();
    const payload = { message: 'hello' };

    appController.handleEmitDemo(payload);

    expect(spy).toHaveBeenCalledWith(payload);
  });
});
