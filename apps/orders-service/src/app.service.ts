import { Injectable } from '@nestjs/common';
import type { Order } from '@repo/shared';

@Injectable()
export class AppService {
  private readonly orders: Order[] = [];

  createOrder(order: Order): Order {
    this.orders.push(order);
    return order;
  }

  getOrders(): Order[] {
    return this.orders;
  }
}
