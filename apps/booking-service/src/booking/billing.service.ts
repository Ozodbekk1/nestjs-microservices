import { Injectable } from '@nestjs/common';
import { MOCK_EVENTS, type MockEvent } from '@repo/shared';
import { CreateBillingDto } from './dto/create-billing.dto';
import { UpdateBillingDto } from './dto/update-billing.dto';

@Injectable()
export class BillingService {
  private readonly events: MockEvent[] = MOCK_EVENTS.map((event) => ({
    ...event,
  }));

  findAllEvents(): MockEvent[] {
    return this.events;
  }

  findOneEvent(id: string): MockEvent | null {
    return this.events.find((event) => event.id === id) ?? null;
  }

  create(createBillingDto: CreateBillingDto) {
    return `This action adds a new billing ${createBillingDto.id}`;
  }

  findAll() {
    return `This action returns all billing`;
  }

  findOne(id: number) {
    return `This action returns a #${id} billing`;
  }

  update(id: string, updateBillingDto: UpdateBillingDto) {
    return `This action updates a #${id} billing`;
  }

  remove(id: number) {
    return `This action removes a #${id} billing`;
  }
}
