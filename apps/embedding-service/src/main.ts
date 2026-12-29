import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { DEFAULT_RABBITMQ_URL, EXCHANGES, QUEUES } from '@repo/shared';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('EmbeddingService');
  const rabbitMqUrl = process.env.RABBITMQ_URL ?? DEFAULT_RABBITMQ_URL;

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [rabbitMqUrl],
        queue: QUEUES.DOCUMENTS_EMBED,
        noAck: false,
        prefetchCount: 1,
        queueOptions: {
          durable: true,
          arguments: {
            'x-dead-letter-exchange': EXCHANGES.DOCUMENT_DLX,
            'x-dead-letter-routing-key': QUEUES.DOCUMENTS_DLQ,
          },
        },
      },
    },
  );

  app.enableShutdownHooks();
  await app.listen();
  logger.log(
    `Embedding microservice listening on ${QUEUES.DOCUMENTS_EMBED} (manual ACK, prefetch=1)`,
  );
}
void bootstrap();
