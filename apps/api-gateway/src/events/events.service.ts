import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { PATTERNS, SERVICES, type MockEvent } from '@repo/shared';
import { lastValueFrom, timeout } from 'rxjs';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';

const RPC_TIMEOUT_MS = 5000;

@Injectable()
export class EventsService {
  constructor(
    @Inject(SERVICES.BOOKING) private readonly bookingClient: ClientProxy,
  ) {}

  create(createEventDto: CreateEventDto) {
    return 'This action adds a new event';
  }

  async findAll(): Promise<MockEvent[]> {
    return lastValueFrom(
      this.bookingClient
        .send<MockEvent[]>(PATTERNS.GET_EVENTS, {})
        .pipe(timeout(RPC_TIMEOUT_MS)),
    );
  }

  async findOne(id: string): Promise<MockEvent> {
    const event = await lastValueFrom(
      this.bookingClient
        .send<MockEvent | null>(PATTERNS.GET_EVENT_BY_ID, { id })
        .pipe(timeout(RPC_TIMEOUT_MS)),
    );

    if (!event) {
      throw new NotFoundException(`Event "${id}" not found`);
    }

    return event;
  }

  update(id: number, updateEventDto: UpdateEventDto) {
    return `This action updates a #${id} event`;
  }

  remove(id: number) {
    return `This action removes a #${id} event`;
  }
}
