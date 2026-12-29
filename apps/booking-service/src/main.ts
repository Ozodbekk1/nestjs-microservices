import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { DEFAULT_RABBITMQ_URL, QUEUES } from '@repo/shared';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('BookingService');
  const rabbitMqUrl = process.env.RABBITMQ_URL ?? DEFAULT_RABBITMQ_URL;

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [rabbitMqUrl],
        queue: QUEUES.BOOKING_REQUESTS,
        queueOptions: {
          durable: false,
        },
      },
    },
  );

  app.enableShutdownHooks();
  await app.listen();
  logger.log(
    `Booking microservice is listening on ${QUEUES.BOOKING_REQUESTS}`,
  );
}
void bootstrap();
