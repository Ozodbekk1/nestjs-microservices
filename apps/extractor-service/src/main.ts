import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { DEFAULT_RABBITMQ_URL, EXCHANGES, QUEUES } from '@repo/shared';
import * as amqp from 'amqplib';
import { AppModule } from './app.module';

async function assertDeadLetterTopology(url: string): Promise<void> {
  const connection = await amqp.connect(url);
  const channel = await connection.createChannel();
  await channel.assertExchange(EXCHANGES.DOCUMENT_DLX, 'direct', {
    durable: true,
  });
  await channel.assertQueue(QUEUES.DOCUMENTS_DLQ, { durable: true });
  await channel.bindQueue(
    QUEUES.DOCUMENTS_DLQ,
    EXCHANGES.DOCUMENT_DLX,
    QUEUES.DOCUMENTS_DLQ,
  );
  await channel.close();
  await connection.close();
}

async function bootstrap() {
  const logger = new Logger('ExtractorService');
  const rabbitMqUrl = process.env.RABBITMQ_URL ?? DEFAULT_RABBITMQ_URL;

  await assertDeadLetterTopology(rabbitMqUrl);

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [rabbitMqUrl],
        queue: QUEUES.DOCUMENTS_EXTRACT,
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
    `Extractor microservice listening on ${QUEUES.DOCUMENTS_EXTRACT} (manual ACK, prefetch=1)`,
  );
}
void bootstrap();
