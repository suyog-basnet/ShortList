import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Envelope<T> {
  success: true;
  data: T;
}

/**
 * Wraps every successful response in a consistent { success, data } envelope.
 * See docs/09-rest-api-design.md.
 */
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<T, Envelope<T>> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<Envelope<T>> {
    return next.handle().pipe(map((data) => ({ success: true, data })));
  }
}
