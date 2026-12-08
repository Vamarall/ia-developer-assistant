import { JwtService } from '@nestjs/jwt';
import { AccessTokenService } from '../shared/access-token.service.js';

const SECRET = 'a'.repeat(32);
const jwt = new JwtService({
  secret: SECRET,
  signOptions: { algorithm: 'HS256', expiresIn: 900 },
  verifyOptions: { algorithms: ['HS256'] },
});

describe('AccessTokenService', () => {
  const service = new AccessTokenService(jwt);
  const userId = '6f1c1e9e-8a3b-4c5d-9e2f-1a2b3c4d5e6f';

  it('signs a token whose payload holds only sub, iat and exp', async () => {
    const token = await service.sign(userId);
    const payload = jwt.decode<Record<string, unknown>>(token);

    expect(Object.keys(payload).sort()).toEqual(['exp', 'iat', 'sub']);
    expect(payload.sub).toBe(userId);
    expect((payload.exp as number) - (payload.iat as number)).toBe(900);
  });

  it('verifies its own tokens', async () => {
    await expect(service.verify(await service.sign(userId))).resolves.toEqual({
      id: userId,
    });
  });

  it('rejects an expired token', async () => {
    // Same secret, but no default expiresIn, so `exp` can be set by hand.
    const expired = await new JwtService({ secret: SECRET }).signAsync({
      sub: userId,
      exp: Math.floor(Date.now() / 1000) - 10,
    });
    await expect(service.verify(expired)).resolves.toBeNull();
  });

  it('rejects a token signed with another secret', async () => {
    const forged = await new JwtService({ secret: 'b'.repeat(32) }).signAsync({
      sub: userId,
    });
    await expect(service.verify(forged)).resolves.toBeNull();
  });

  it('rejects an unsigned token (alg: none)', async () => {
    const encode = (value: object) =>
      Buffer.from(JSON.stringify(value)).toString('base64url');
    const unsigned = `${encode({ alg: 'none', typ: 'JWT' })}.${encode({ sub: userId })}.`;
    await expect(service.verify(unsigned)).resolves.toBeNull();
  });

  it('rejects garbage and tokens without sub', async () => {
    await expect(service.verify('not-a-jwt')).resolves.toBeNull();
    await expect(
      service.verify(await jwt.signAsync({ foo: 1 })),
    ).resolves.toBeNull();
  });
});
