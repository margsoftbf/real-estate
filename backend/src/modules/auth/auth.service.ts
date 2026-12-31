import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from '../users/entities/user.entity';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { LoginResponseDto } from './dto/login.response.dto';
import { ExceptionConstants, UnauthorizedException } from '../../exceptions';
import { JwtPayload } from './jwt/jwt-payload.interface';
import { isUniqueViolation } from '../../db/is-unique-violation';
import { generateRandomString } from '../../utils/utils';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
  ) {}

  async register(registerDto: RegisterDto): Promise<void> {
    const existingUser = await this.userRepository.findOne({
      where: { email: registerDto.email },
    });

    if (existingUser) {
      throw new ConflictException(
        ExceptionConstants.AuthErrors.userAlreadyExists,
      );
    }

    const passwordHash = await bcrypt.hash(registerDto.password, 10);

    const user = this.userRepository.create({
      firstName: registerDto.firstName || null,
      lastName: registerDto.lastName || null,
      email: registerDto.email,
      passwordHash,
      role: registerDto.role,
      privacyConsent: registerDto.privacyConsent,
      marketingConsent: registerDto.marketingConsent || false,
      slug: generateRandomString(12),
    });

    try {
      await this.userRepository.save(user);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException(
          ExceptionConstants.AuthErrors.userAlreadyExists,
        );
      }

      throw error;
    }
  }

  async login(loginDto: LoginDto): Promise<LoginResponseDto> {
    const user = await this.userRepository.findOne({
      where: { email: loginDto.email },
    });

    if (!user?.passwordHash || !user.isActive) {
      throw new UnauthorizedException(
        ExceptionConstants.AuthErrors.invalidCredentials,
      );
    }

    const isPasswordValid = await bcrypt.compare(
      loginDto.password,
      user.passwordHash,
    );

    if (!isPasswordValid) {
      throw new UnauthorizedException(
        ExceptionConstants.AuthErrors.invalidCredentials,
      );
    }

    await this.userRepository.update(user.id, {
      lastLoginAt: new Date(),
    });

    const payload: JwtPayload = {
      sub: user.id,
      email: user.email,
      role: user.role,
    };

    const access_token = this.jwtService.sign(payload);

    return { access_token };
  }
}
