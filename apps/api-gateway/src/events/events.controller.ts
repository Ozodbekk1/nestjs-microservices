import { Controller, Get, Param, Post } from '@nestjs/common';
import { EventPattern, MessagePattern, Payload } from '@nestjs/microservices';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { PATTERNS } from '@repo/shared';

@Controller()
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post('/tickets/reserve')
  @EventPattern(PATTERNS.RESERVE_TICKET)
  create(@Payload() createEventDto: CreateEventDto) {
    return this.eventsService.create(createEventDto);
  }

  @Get('events')
  findAll() {
    return this.eventsService.findAll();
  }

  @Get('events/:id')
  findOne(@Param('id') id: string) {
    return this.eventsService.findOne(id);
  }

  @MessagePattern('updateEvent')
  update(@Payload() updateEventDto: UpdateEventDto) {
    return this.eventsService.update(updateEventDto.id, updateEventDto);
  }

  @MessagePattern('removeEvent')
  remove(@Payload() id: number) {
    return this.eventsService.remove(id);
  }
}
