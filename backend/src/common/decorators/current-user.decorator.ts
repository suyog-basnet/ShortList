import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/** Shape attached to `request.user` by JwtStrategy.validate(). */
export interface AuthUser {
  id: string;
  email: string;
}

/**
 * Extracts the authenticated user (attached to the request by JwtAuthGuard)
 * inside a controller method, e.g. `@CurrentUser() user: AuthUser`.
 */
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): AuthUser => {
  const request = ctx.switchToHttp().getRequest();
  return request.user;
});
