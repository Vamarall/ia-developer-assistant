import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'auth:isPublic';

/**
 * Opens a route (or a whole controller) to unauthenticated callers. Every
 * other route requires a valid access token: the API is closed by default,
 * so forgetting a decorator fails safe.
 */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
