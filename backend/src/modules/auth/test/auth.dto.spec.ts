import 'reflect-metadata';
import { LoginDto } from '../contexts/login/login.dto.js';
import { RefreshTokenDto } from '../contexts/refresh/refresh-token.dto.js';
import { errorsOf, validate } from '../../../../test/helpers/validation.js';

describe('LoginDto', () => {
  it('trims the e-mail and keeps the password as typed', async () => {
    await expect(
      validate(LoginDto, { email: ' ada@example.com ', password: ' pw ' }),
    ).resolves.toEqual({ email: 'ada@example.com', password: ' pw ' });
  });

  it.each([
    ['missing e-mail', { password: 'pw' }],
    ['invalid e-mail', { email: 'nope', password: 'pw' }],
    ['missing password', { email: 'ada@example.com' }],
    ['empty password', { email: 'ada@example.com', password: '' }],
    ['long password', { email: 'ada@example.com', password: 'a'.repeat(129) }],
    [
      'unknown field',
      { email: 'ada@example.com', password: 'pw', role: 'admin' },
    ],
  ])('rejects %s', async (_, payload) => {
    expect(await errorsOf(LoginDto, payload)).not.toHaveLength(0);
  });
});

describe('RefreshTokenDto', () => {
  it.each([
    ['missing', {}],
    ['empty', { refreshToken: '' }],
    ['non-string', { refreshToken: 123 }],
    ['oversized', { refreshToken: 'a'.repeat(513) }],
  ])('rejects a %s token', async (_, payload) => {
    expect(await errorsOf(RefreshTokenDto, payload)).not.toHaveLength(0);
  });
});
