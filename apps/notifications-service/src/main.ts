import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { DEFAULT_RABBITMQ_URL, QUEUES } from '@repo/shared';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('NotificationsService');
  const rabbitMqUrl = process.env.RABBITMQ_URL ?? DEFAULT_RABBITMQ_URL;

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [rabbitMqUrl],
        queue: QUEUES.NOTIFICATIONS,
        queueOptions: {
          durable: false,
        },
      },
    },
  );

  app.enableShutdownHooks();
  await app.listen();
  logger.log(
    `Notifications microservice is listening on ${QUEUES.NOTIFICATIONS}`,
  );
}
void bootstrap();
