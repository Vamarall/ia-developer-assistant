import 'reflect-metadata';
import { CreateUserDto } from '../contexts/create/create-user.dto.js';
import { errorsOf, validate } from '../../../../test/helpers/validation.js';

const PW = 'correct-horse';

describe('CreateUserDto', () => {
  it('accepts a valid payload and trims strings', async () => {
    const dto = await validate(CreateUserDto, {
      name: '  Ana  ',
      email: ' ana@mail.com ',
      password: ' pass word ',
    });
    expect(dto).toBeInstanceOf(CreateUserDto);
    // The password is kept as typed: spaces are valid characters.
    expect(dto).toEqual({
      name: 'Ana',
      email: 'ana@mail.com',
      password: ' pass word ',
    });
  });

  it.each([
    ['missing name', { email: 'ana@mail.com', password: PW }],
    [
      'whitespace-only name',
      { name: '   ', email: 'ana@mail.com', password: PW },
    ],
    ['short name', { name: 'A', email: 'ana@mail.com', password: PW }],
    [
      'long name',
      { name: 'a'.repeat(151), email: 'ana@mail.com', password: PW },
    ],
    ['non-string name', { name: 123, email: 'ana@mail.com', password: PW }],
    ['missing email', { name: 'Ana', password: PW }],
    ['invalid email', { name: 'Ana', email: 'not-an-email', password: PW }],
    [
      'long email',
      { name: 'Ana', email: `${'a'.repeat(250)}@mail.com`, password: PW },
    ],
    ['missing password', { name: 'Ana', email: 'ana@mail.com' }],
    [
      'short password',
      { name: 'Ana', email: 'ana@mail.com', password: '1234567' },
    ],
    [
      'long password',
      { name: 'Ana', email: 'ana@mail.com', password: 'a'.repeat(129) },
    ],
    [
      'non-string password',
      { name: 'Ana', email: 'ana@mail.com', password: 12345678 },
    ],
  ])('rejects %s', async (_, payload) => {
    expect(await errorsOf(CreateUserDto, payload)).not.toHaveLength(0);
  });

  it('rejects database-managed fields', async () => {
    const errors = await errorsOf(CreateUserDto, {
      name: 'Ana',
      email: 'ana@mail.com',
      password: PW,
      id: '6f1c1e9e-8a3b-4c5d-9e2f-1a2b3c4d5e6f',
      createdAt: '2026-01-01',
    });
    expect(errors).toEqual(
      expect.arrayContaining([
        'property id should not exist',
        'property createdAt should not exist',
      ]),
    );
  });
});
