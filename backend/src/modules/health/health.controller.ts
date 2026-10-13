import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import { DataSource } from 'typeorm';
import { Public } from '../../common/decorators/public.decorator';
import { AiService } from '../ai/ai.service';

/**
 * Liveness/readiness probe. Checks a real DB round-trip (503 if it fails) and reports whether
 * the AI provider is configured. It deliberately does NOT call the LLM, which would cost money
 * and make health checks flaky.
 */
@ApiTags('health')
@Controller('health')
export class HealthController {
  constructor(
    private readonly dataSource: DataSource,
    private readonly ai: AiService,
  ) {}

  @Public()
  @SkipThrottle()
  @Get()
  async check() {
    let db: 'up' | 'down' = 'up';
    try {
      await this.dataSource.query('SELECT 1');
    } catch {
      db = 'down';
    }
    const body = {
      status: db === 'up' ? 'ok' : 'degraded',
      db,
      aiProvider: this.ai.isConfigured() ? 'configured' : 'not_configured',
      timestamp: new Date().toISOString(),
    };
    if (db === 'down') throw new ServiceUnavailableException(body);
    return body;
  }
}
