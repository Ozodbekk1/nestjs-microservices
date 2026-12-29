import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import {
  DEFAULT_RABBITMQ_URL,
  EXCHANGES,
  QUEUES,
  SERVICES,
} from '@repo/shared';
import { DocumentsController } from './documents.controller';
import { DocumentsService } from './documents.service';

const rabbitMqUrl = process.env.RABBITMQ_URL ?? DEFAULT_RABBITMQ_URL;

@Module({
  imports: [
    ClientsModule.register([
      {
        name: SERVICES.EXTRACTOR,
        transport: Transport.RMQ,
        options: {
          urls: [rabbitMqUrl],
          queue: QUEUES.DOCUMENTS_EXTRACT,
          queueOptions: {
            durable: true,
            arguments: {
              'x-dead-letter-exchange': EXCHANGES.DOCUMENT_DLX,
              'x-dead-letter-routing-key': QUEUES.DOCUMENTS_DLQ,
            },
          },
        },
      },
      {
        name: SERVICES.EMBEDDING,
        transport: Transport.RMQ,
        options: {
          urls: [rabbitMqUrl],
          queue: QUEUES.DOCUMENTS_EMBED,
          queueOptions: {
            durable: true,
            arguments: {
              'x-dead-letter-exchange': EXCHANGES.DOCUMENT_DLX,
              'x-dead-letter-routing-key': QUEUES.DOCUMENTS_DLQ,
            },
          },
        },
      },
    ]),
  ],
  controllers: [DocumentsController],
  providers: [DocumentsService],
})
export class DocumentsModule {}
