import {
  BadGatewayException,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  GenerateDescriptionDto,
  PropertyDescriptionResponse,
} from './dto/generate-description.dto';
import { LimitRequests } from '../../../config/throttler.config';
import { JwtAuthGuard } from '../../auth/jwt/jwt-auth.guard';
import { Roles, RolesGuard } from '../../auth/roles';
import { LlmService } from './llm.service';
import { UserRole } from '../../users/entities/user.entity';

interface GenerateDescriptionResult {
  success: true;
  data: PropertyDescriptionResponse;
}

@Controller('llm/properties')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.LANDLORD, UserRole.ADMIN)
export class LlmController {
  private readonly logger = new Logger(LlmController.name);

  constructor(private readonly llmService: LlmService) {}

  @Post('generate-description')
  @LimitRequests()
  @HttpCode(HttpStatus.OK)
  async generatePropertyDescription(
    @Body() generateDescriptionDto: GenerateDescriptionDto,
  ): Promise<GenerateDescriptionResult> {
    try {
      const data = await this.llmService.generatePropertyDescription(
        generateDescriptionDto,
      );

      return { success: true, data };
    } catch (error) {
      this.logger.error('Failed to generate a property description', error);

      throw new BadGatewayException(
        'Failed to generate a property description',
      );
    }
  }
}
