import { Body, Controller, Post } from '@nestjs/common';
import { LimitRequests } from '../../../config/throttler.config';
import { ApplicationsPublicService } from './applications.public.service';
import { ApplicationsPublicCreateDto } from './dto/applications-public-create.dto';

@Controller('applications')
export class ApplicationsPublicController {
  constructor(
    private readonly applicationsPublicService: ApplicationsPublicService,
  ) {}

  @Post()
  @LimitRequests()
  create(@Body() createApplicationDto: ApplicationsPublicCreateDto) {
    return this.applicationsPublicService.create(createApplicationDto);
  }
}
