import { join } from 'path';
import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import configuration from './config/configuration';
import { validateEnv } from './config/env.validation';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';

import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { ResumeModule } from './modules/resume/resume.module';
import { JobDescriptionModule } from './modules/job-description/job-description.module';
import { AnalysisModule } from './modules/analysis/analysis.module';
import { AtsModule } from './modules/ats/ats.module';
import { ComparisonModule } from './modules/comparison/comparison.module';
import { InterviewModule } from './modules/interview/interview.module';
import { CoverLetterModule } from './modules/cover-letter/cover-letter.module';
import { CareerAdviceModule } from './modules/career-advice/career-advice.module';
import { HistoryModule } from './modules/history/history.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { AiModule } from './modules/ai/ai.module';
import { StorageModule } from './modules/storage/storage.module';
import { HealthModule } from './modules/health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration], validate: validateEnv }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => [
        { ttl: config.getOrThrow<number>('throttle.ttlMs'), limit: config.getOrThrow<number>('throttle.limit') },
      ],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'postgres' as const,
        host: config.getOrThrow<string>('database.host'),
        port: config.getOrThrow<number>('database.port'),
        username: config.getOrThrow<string>('database.user'),
        password: config.getOrThrow<string>('database.password'),
        database: config.getOrThrow<string>('database.name'),
        ssl: config.get('database.ssl') ? { rejectUnauthorized: false } : false,
        autoLoadEntities: true,
        synchronize: config.get<boolean>('database.synchronize') ?? false,
        migrations: [join(__dirname, 'database', 'migrations', '*{.ts,.js}')],
        migrationsRun: !config.get<boolean>('database.synchronize'),
      }),
    }),
    AuthModule,
    UsersModule,
    ResumeModule,
    JobDescriptionModule,
    AnalysisModule,
    AtsModule,
    ComparisonModule,
    InterviewModule,
    CoverLetterModule,
    CareerAdviceModule,
    HistoryModule,
    DashboardModule,
    AiModule,
    StorageModule,
    HealthModule,
  ],
  providers: [
    // Order matters: rate-limit first, then authenticate.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
  ],
})
export class AppModule {}
