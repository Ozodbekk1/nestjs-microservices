jest.mock('amqp-connection-manager', () => ({
  connect: jest.fn(),
}));

import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { SERVICES } from '@repo/shared';
import request from 'supertest';
import { App } from 'supertest/types';
import { of } from 'rxjs';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(SERVICES.ORDERS)
      .useValue({ emit: jest.fn(), send: jest.fn(() => of([])) })
      .overrideProvider(SERVICES.NOTIFICATIONS)
      .useValue({ emit: jest.fn() })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  afterEach(async () => {
    await app.close();
  });
});
