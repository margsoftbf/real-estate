import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        const url = configService.getOrThrow<string>('DATABASE_URL');

        return {
          type: 'postgres',
          url,
          entities: [__dirname + '/../**/*.entity.{js,ts}'],
          migrations: [__dirname + '/migrations/*{.ts,.js}'],
          retryAttempts: 3,
          synchronize: false,
          migrationsRun: true,
          ssl:
            process.env.NODE_ENV === 'production' &&
            new URL(url).searchParams.get('sslmode') !== 'disable'
              ? {
                  rejectUnauthorized: false,
                }
              : false,
          logging: false,
        };
      },
    }),
  ],
})
export class DatabaseModule {}
