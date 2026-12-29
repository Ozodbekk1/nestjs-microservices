import { Test, TestingModule } from '@nestjs/testing';
import { PATTERNS, SERVICES } from '@repo/shared';
import { of } from 'rxjs';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;
  const ordersClientMock = {
    emit: jest.fn(),
    send: jest.fn(),
  };
  const notificationsClientMock = {
    emit: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        { provide: SERVICES.ORDERS, useValue: ordersClientMock },
        { provide: SERVICES.NOTIFICATIONS, useValue: notificationsClientMock },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  it('should return "Hello World!"', () => {
    expect(appController.getHello()).toBe('Hello World!');
  });

  it('should emit order_created to orders and notifications services', () => {
    const result = appController.createOrder({
      product: 'Laptop',
      quantity: 2,
      price: 1200,
    });

    expect(result.order.product).toBe('Laptop');
    expect(ordersClientMock.emit).toHaveBeenCalledWith(
      PATTERNS.ORDER_CREATED,
      result.order,
    );
    expect(notificationsClientMock.emit).toHaveBeenCalledWith(
      PATTERNS.ORDER_CREATED,
      result.order,
    );
  });

  it('should fetch orders via send pattern', async () => {
    const orders = [
      {
        id: '1',
        product: 'Laptop',
        quantity: 1,
        price: 1200,
        createdAt: '2026-01-01T00:00:00.000Z',
      },
    ];
    ordersClientMock.send.mockReturnValue(of(orders));

    await expect(appController.getOrders()).resolves.toEqual(orders);
    expect(ordersClientMock.send).toHaveBeenCalledWith(PATTERNS.GET_ORDERS, {});
  });
});
