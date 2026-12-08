import { Injectable } from '@nestjs/common';
import argon2 from 'argon2';

/**
 * Hashes and verifies passwords with Argon2id, using the library defaults
 * (64 MiB, 3 iterations, parallelism 4), above the OWASP minimum.
 * The parameters are stored inside each hash, so they can be raised later
 * without breaking existing hashes.
 */
@Injectable()
export class PasswordHasher {
  private dummyHash?: Promise<string>;

  hash(password: string): Promise<string> {
    return argon2.hash(password, { type: argon2.argon2id });
  }

  /**
   * True only when `hash` exists and matches. With no hash (unknown e-mail,
   * user without a password) it still verifies against a dummy hash, so
   * every attempt costs the same time and the response timing does not
   * reveal which e-mails are registered.
   */
  async verify(
    password: string,
    hash: string | null | undefined,
  ): Promise<boolean> {
    const target = hash ?? (await this.getDummyHash());
    try {
      const matches = await argon2.verify(target, password);
      return matches && hash != null;
    } catch {
      // A malformed hash in the database is treated as a failed check.
      return false;
    }
  }

  private getDummyHash(): Promise<string> {
    this.dummyHash ??= this.hash('dummy-password-for-timing-equalization');
    return this.dummyHash;
  }
}
