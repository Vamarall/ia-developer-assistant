/**
 * The e-mail is already used by another user. It carries no HTTP meaning:
 * services decide how to expose it.
 */
export class DuplicateUserEmailError extends Error {
  constructor() {
    super('A user with this e-mail already exists.');
    this.name = 'DuplicateUserEmailError';
  }
}
