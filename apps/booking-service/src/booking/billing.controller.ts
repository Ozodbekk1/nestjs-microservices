import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PATTERNS } from '@repo/shared';
import { BillingService } from './billing.service';
import { CreateBillingDto } from './dto/create-billing.dto';
import { UpdateBillingDto } from './dto/update-billing.dto';

@Controller()
export class BillingController {
  constructor(private readonly billingService: BillingService) {}

  @MessagePattern(PATTERNS.GET_EVENTS)
  findAllEvents() {
    return this.billingService.findAllEvents();
  }

  @MessagePattern(PATTERNS.GET_EVENT_BY_ID)
  findOneEvent(@Payload() payload: { id: string }) {
    return this.billingService.findOneEvent(payload.id);
  }

  @MessagePattern('createBilling')
  create(@Payload() createBillingDto: CreateBillingDto) {
    return this.billingService.create(createBillingDto);
  }

  @MessagePattern('findAllBilling')
  findAll() {
    return this.billingService.findAll();
  }

  @MessagePattern('findOneBilling')
  findOne(@Payload() id: number) {
    return this.billingService.findOne(id);
  }

  @MessagePattern('updateBilling')
  update(@Payload() updateBillingDto: UpdateBillingDto) {
    return this.billingService.update(updateBillingDto.id, updateBillingDto);
  }

  @MessagePattern('removeBilling')
  remove(@Payload() id: number) {
    return this.billingService.remove(id);
  }
}
