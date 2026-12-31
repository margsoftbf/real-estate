import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  UseGuards,
} from '@nestjs/common';
import { LimitRequests, LimitSignIns } from '../../config/throttler.config';
import { AuthService } from './auth.service';
import { PasswordService } from './password.service';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { AuthUser } from './decorator/auth-user.decorator';
import { ChangePasswordDto } from './dto/change-password.dto';
import { JwtAuthGuard } from './jwt/jwt-auth.guard';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { LoginResponseDto } from './dto/login.response.dto';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly passwordService: PasswordService,
  ) {}

  @Post('register')
  @LimitRequests()
  @HttpCode(HttpStatus.NO_CONTENT)
  async register(@Body() registerDto: RegisterDto) {
    return this.authService.register(registerDto);
  }

  @Post('login')
  @LimitSignIns()
  async login(@Body() loginDto: LoginDto): Promise<LoginResponseDto> {
    return this.authService.login(loginDto);
  }

  @Post('forgot-password')
  @LimitRequests()
  @HttpCode(HttpStatus.NO_CONTENT)
  forgotPassword(@Body() { email }: ForgotPasswordDto): Promise<void> {
    return this.passwordService.requestReset(email);
  }

  @Post('reset-password')
  @LimitRequests()
  @HttpCode(HttpStatus.NO_CONTENT)
  resetPassword(@Body() { token, password }: ResetPasswordDto): Promise<void> {
    return this.passwordService.reset(token, password);
  }

  @Post('change-password')
  @LimitRequests()
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.NO_CONTENT)
  changePassword(
    @Body() { currentPassword, password }: ChangePasswordDto,
    @AuthUser('id') userId: string,
  ): Promise<void> {
    return this.passwordService.change(userId, currentPassword, password);
  }
}
