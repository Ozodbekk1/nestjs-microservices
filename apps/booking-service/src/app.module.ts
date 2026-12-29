import { Module } from '@nestjs/common';
import { BillingModule } from './booking/billing.module';

@Module({
  imports: [BillingModule],
  controllers: [],
  providers: [],
})
export class AppModule {}
