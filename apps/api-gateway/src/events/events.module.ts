import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { DEFAULT_RABBITMQ_URL, QUEUES, SERVICES } from '@repo/shared';
import { EventsService } from './events.service';
import { EventsController } from './events.controller';

const rabbitMqUrl = process.env.RABBITMQ_URL ?? DEFAULT_RABBITMQ_URL;

@Module({
  imports: [
    ClientsModule.register([
      {
        name: SERVICES.BOOKING,
        transport: Transport.RMQ,
        options: {
          urls: [rabbitMqUrl],
          queue: QUEUES.BOOKING_REQUESTS,
          queueOptions: {
            durable: false,
          },
        },
      },
    ]),
  ],
  controllers: [EventsController],
  providers: [EventsService],
})
export class EventsModule {}
