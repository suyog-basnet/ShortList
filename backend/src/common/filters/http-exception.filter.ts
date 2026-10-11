import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

/**
 * Global exception filter — normalizes every thrown error into a consistent
 * JSON error envelope. Unexpected errors are logged server-side with a stack
 * trace but never leaked to the client.
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('HttpExceptionFilter');

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const isHttp = exception instanceof HttpException;
    const status = isHttp ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;
    const body: unknown = isHttp ? exception.getResponse() : 'Internal server error';

    if (status >= 500) {
      const err = exception as Error;
      this.logger.error(`${request.method} ${request.url} -> ${status}: ${err?.message}`, err?.stack);
    }

    const obj = typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : undefined;
    response.status(status).json({
      success: false,
      statusCode: status,
      message: obj?.message ?? body,
      error: obj?.error ?? undefined,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }
}
