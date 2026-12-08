import { UserCredentialsService } from '../public/user-credentials.service.js';
import { PasswordHasher } from '../security/password-hasher.service.js';
import {
  asUserRepository,
  createUserRepositoryMock,
  UserRepositoryMock,
} from '../../../../test/helpers/user.mocks.js';

describe('UserCredentialsService', () => {
  let repository: UserRepositoryMock;
  let verify: ReturnType<typeof vi.fn>;
  let service: UserCredentialsService;
  const id = '6f1c1e9e-8a3b-4c5d-9e2f-1a2b3c4d5e6f';

  beforeEach(() => {
    repository = createUserRepositoryMock();
    verify = vi.fn();
    service = new UserCredentialsService(asUserRepository(repository), {
      verify,
    } as unknown as PasswordHasher);
  });

  it('returns only the user id for valid credentials', async () => {
    repository.findCredentialsByEmail.mockResolvedValue({
      id,
      passwordHash: 'h',
    });
    verify.mockResolvedValue(true);

    await expect(
      service.verifyCredentials('ada@example.com', 'pw'),
    ).resolves.toEqual({ id });
    expect(verify).toHaveBeenCalledWith('pw', 'h');
  });

  it('returns null for a wrong password', async () => {
    repository.findCredentialsByEmail.mockResolvedValue({
      id,
      passwordHash: 'h',
    });
    verify.mockResolvedValue(false);

    await expect(
      service.verifyCredentials('ada@example.com', 'x'),
    ).resolves.toBeNull();
  });

  it('still runs the hash check for an unknown e-mail (timing)', async () => {
    repository.findCredentialsByEmail.mockResolvedValue(null);
    verify.mockResolvedValue(false);

    await expect(
      service.verifyCredentials('nobody@example.com', 'pw'),
    ).resolves.toBeNull();
    expect(verify).toHaveBeenCalledWith('pw', undefined);
  });

  it('returns null for a user without a password', async () => {
    repository.findCredentialsByEmail.mockResolvedValue({
      id,
      passwordHash: null,
    });
    verify.mockResolvedValue(false);

    await expect(
      service.verifyCredentials('ada@example.com', 'pw'),
    ).resolves.toBeNull();
    expect(verify).toHaveBeenCalledWith('pw', null);
  });
});
