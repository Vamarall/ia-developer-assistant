import type { NestExpressApplication } from '@nestjs/platform-express';

/**
 * Makes `req.ip` the real client address when the app runs behind proxies
 * or load balancers. Without it `req.ip` is the proxy's address, and every
 * IP-based control (the login/refresh rate limit) puts all clients in one
 * bucket.
 *
 * `hops` is the number of trusted proxies in front of the app. Express then
 * takes the address that many entries from the right of X-Forwarded-For.
 * A number is used on purpose, not `true`: trusting every hop would let a
 * client send its own X-Forwarded-For and pick any IP, dodging the limit.
 * Unset or 0 keeps the Express default (the socket address), correct when
 * clients connect to the app directly.
 */
export function applyTrustProxy(
  app: Pick<NestExpressApplication, 'set'>,
  hops: number | undefined,
): void {
  if (hops && hops > 0) app.set('trust proxy', hops);
}
