/**
 * The owner referenced by a new project does not exist (the access token is
 * still valid, but its user was deleted). It carries no HTTP meaning:
 * services decide how to expose it.
 */
export class OwnerNotFoundError extends Error {
  constructor() {
    super('The project owner does not exist.');
    this.name = 'OwnerNotFoundError';
  }
}
