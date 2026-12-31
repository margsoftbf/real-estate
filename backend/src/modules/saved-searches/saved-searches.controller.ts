import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthUser } from '../auth/decorator/auth-user.decorator';
import { JwtAuthGuard } from '../auth/jwt/jwt-auth.guard';
import { SavedSearchCreateDto } from './dto/saved-search-create.dto';
import { SavedSearchUpdateDto } from './dto/saved-search-update.dto';
import { SavedSearchResponseDto } from './dto/saved-search.response.dto';
import { SavedSearchesService } from './saved-searches.service';

@Controller('tenant/saved-searches')
@UseGuards(JwtAuthGuard)
export class SavedSearchesController {
  constructor(private readonly savedSearchesService: SavedSearchesService) {}

  @Get()
  findAll(@AuthUser('id') userId: string): Promise<SavedSearchResponseDto[]> {
    return this.savedSearchesService.findAll(userId);
  }

  @Post()
  @HttpCode(HttpStatus.NO_CONTENT)
  create(
    @Body() search: SavedSearchCreateDto,
    @AuthUser('id') userId: string,
  ): Promise<void> {
    return this.savedSearchesService.create(search, userId);
  }

  @Patch(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() changes: SavedSearchUpdateDto,
    @AuthUser('id') userId: string,
  ): Promise<void> {
    return this.savedSearchesService.update(id, changes, userId);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(
    @Param('id', ParseUUIDPipe) id: string,
    @AuthUser('id') userId: string,
  ): Promise<void> {
    return this.savedSearchesService.remove(id, userId);
  }
}
