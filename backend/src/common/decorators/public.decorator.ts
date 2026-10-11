import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/**
 * Marks a route as not requiring authentication.
 * Used by JwtAuthGuard to skip the token check. See docs/14-authentication-flow.md.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
