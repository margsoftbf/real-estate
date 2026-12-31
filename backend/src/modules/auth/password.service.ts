import { BadRequestException, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { isUUID } from 'class-validator';
import { EntityManager, IsNull, Repository } from 'typeorm';
import { ExceptionConstants } from '../../exceptions';
import { EmailQueueService } from '../emails/email-queue.service';
import { User } from '../users/entities/user.entity';

const RESET_SUBJECT = 'Reset your password';
const MAX_RESETS_PER_HOUR = 3;
const HOUR_MS = 3_600_000;

@Injectable()
export class PasswordService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
    private configService: ConfigService,
    private emailQueue: EmailQueueService,
  ) {}

  // The caller never learns whether the account exists or the limit was reached.
  async requestReset(email: string): Promise<void> {
    await this.userRepository.manager.transaction(async (manager) => {
      // The lock makes parallel requests wait, so each one counts the emails before it.
      const user = await manager.findOne(User, {
        where: { email, isActive: true },
        loadEagerRelations: false,
        lock: { mode: 'pessimistic_write' },
      });

      if (!user || (await this.hasTooManyResets(email, manager))) {
        return;
      }

      const token = this.jwtService.sign(
        { sub: user.id },
        { secret: this.getSecret(user), expiresIn: '1h' },
      );
      const frontendUrl = this.configService.get(
        'FRONTEND_URL',
        'http://localhost:3000',
      );

      await this.emailQueue.add(
        {
          recipient: user.email,
          subject: RESET_SUBJECT,
          text: `Open this link within an hour to set a new password:\n\n${frontendUrl}/reset-password#token=${token}\n\nIf you did not ask for it, ignore this email.`,
        },
        manager,
      );
    });
  }

  async reset(token: string, password: string): Promise<void> {
    const user = await this.findTokenOwner(token);

    if (!user || !(await this.replacePassword(user, password))) {
      throw new BadRequestException(
        ExceptionConstants.AuthErrors.invalidResetToken,
      );
    }
  }

  async change(
    userId: string,
    currentPassword: string,
    password: string,
  ): Promise<void> {
    const user = await this.userRepository.findOneByOrFail({ id: userId });
    const isCurrentValid =
      user.passwordHash !== null &&
      (await bcrypt.compare(currentPassword, user.passwordHash));

    if (!isCurrentValid || !(await this.replacePassword(user, password))) {
      throw new BadRequestException(
        ExceptionConstants.AuthErrors.wrongCurrentPassword,
      );
    }
  }

  private async hasTooManyResets(
    recipient: string,
    manager: EntityManager,
  ): Promise<boolean> {
    const count = await this.emailQueue.countSince(
      { recipient, subject: RESET_SUBJECT },
      new Date(Date.now() - HOUR_MS),
      manager,
    );

    return count >= MAX_RESETS_PER_HOUR;
  }

  // The old hash in the condition lets only one of two parallel changes through.
  private async replacePassword(
    { id, passwordHash }: User,
    password: string,
  ): Promise<boolean> {
    const { affected } = await this.userRepository.update(
      { id, passwordHash: passwordHash ?? IsNull() },
      {
        passwordHash: await bcrypt.hash(password, 10),
        passwordChangedAt: new Date(),
      },
    );

    return affected === 1;
  }

  private async findTokenOwner(token: string): Promise<User | null> {
    const payload = this.jwtService.decode<{ sub?: string } | null>(token);

    if (!isUUID(payload?.sub)) {
      return null;
    }

    const user = await this.userRepository.findOneBy({
      id: payload?.sub,
      isActive: true,
    });

    if (!user) {
      return null;
    }

    try {
      this.jwtService.verify(token, { secret: this.getSecret(user) });

      return user;
    } catch {
      return null;
    }
  }

  // The password hash in the secret makes a token useless after the first reset.
  private getSecret({ passwordHash }: User): string {
    return `${this.configService.getOrThrow('JWT_SECRET')}${passwordHash}`;
  }
}
