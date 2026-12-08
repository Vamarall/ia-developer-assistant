import { PasswordHasher } from '../security/password-hasher.service.js';

describe('PasswordHasher', () => {
  const hasher = new PasswordHasher();

  it('hashes with Argon2id and a random salt', async () => {
    const first = await hasher.hash('correct-horse');
    const second = await hasher.hash('correct-horse');

    expect(first).toMatch(/^\$argon2id\$/);
    expect(first).not.toContain('correct-horse');
    expect(first).not.toBe(second);
  });

  it('verifies the right password and rejects a wrong one', async () => {
    const hash = await hasher.hash('correct-horse');

    await expect(hasher.verify('correct-horse', hash)).resolves.toBe(true);
    await expect(hasher.verify('wrong-horse', hash)).resolves.toBe(false);
  });

  it('returns false without a hash, after checking a dummy one', async () => {
    await expect(hasher.verify('anything', null)).resolves.toBe(false);
    await expect(hasher.verify('anything', undefined)).resolves.toBe(false);
  });

  it('returns false for a malformed hash instead of throwing', async () => {
    await expect(hasher.verify('anything', 'not-a-hash')).resolves.toBe(false);
  });
});
