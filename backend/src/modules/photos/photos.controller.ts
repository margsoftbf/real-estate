import {
  Controller,
  ParseFilePipe,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBody, ApiConsumes } from '@nestjs/swagger';
import { LimitUploads } from '../../config/throttler.config';
import { JwtAuthGuard } from '../auth/jwt/jwt-auth.guard';
import { Roles, RolesGuard } from '../auth/roles';
import { UserRole } from '../users/entities/user.entity';
import { PhotoResponseDto } from './photo.response.dto';
import { PhotosService } from './photos.service';

const MAX_PHOTO_BYTES = 4 * 1024 * 1024;

@Controller('landlord/photos')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.LANDLORD, UserRole.ADMIN)
export class PhotosController {
  constructor(private readonly photosService: PhotosService) {}

  @Post()
  @LimitUploads()
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { photo: { type: 'string', format: 'binary' } },
    },
  })
  @UseInterceptors(
    FileInterceptor('photo', { limits: { fileSize: MAX_PHOTO_BYTES } }),
  )
  upload(
    @UploadedFile(new ParseFilePipe()) { buffer }: Express.Multer.File,
  ): Promise<PhotoResponseDto> {
    return this.photosService.upload(buffer);
  }
}
