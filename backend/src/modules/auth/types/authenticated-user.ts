/**
 * Who is calling, as proven by a valid access token. Deliberately minimal:
 * whatever else a route needs (profile, permissions) is loaded from its
 * owner module, so it is always current.
 */
export interface AuthenticatedUser {
  id: string;
}
