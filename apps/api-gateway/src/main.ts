import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  const logger = new Logger('ApiGateway');
  const port = process.env.PORT ?? 8080;

  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  await app.listen(port);
  logger.log(`API Gateway is running on http://localhost:${port}`);
}
void bootstrap();
