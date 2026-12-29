import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { DEFAULT_RABBITMQ_URL, QUEUES, SERVICES } from '@repo/shared';
import { AppController } from './app.controller';
import { AppService } from './app.service';

const rabbitMqUrl = process.env.RABBITMQ_URL ?? DEFAULT_RABBITMQ_URL;

@Module({
  imports: [
    ClientsModule.register([
      {
        name: SERVICES.NOTIFICATIONS,
        transport: Transport.RMQ,
        options: {
          urls: [rabbitMqUrl],
          queue: QUEUES.NOTIFICATIONS,
          queueOptions: {
            durable: false,
          },
        },
      },
    ]),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
