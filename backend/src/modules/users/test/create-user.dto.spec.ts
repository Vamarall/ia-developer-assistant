import 'reflect-metadata';
import { CreateUserDto } from '../contexts/create/create-user.dto.js';
import { errorsOf, validate } from '../../../../test/helpers/validation.js';

describe('CreateUserDto', () => {
  it('accepts a valid payload and trims strings', async () => {
    const dto = await validate(CreateUserDto, {
      name: '  Ana  ',
      email: ' ana@mail.com ',
    });
    expect(dto).toBeInstanceOf(CreateUserDto);
    expect(dto).toEqual({ name: 'Ana', email: 'ana@mail.com' });
  });

  it.each([
    ['missing name', { email: 'ana@mail.com' }],
    ['whitespace-only name', { name: '   ', email: 'ana@mail.com' }],
    ['short name', { name: 'A', email: 'ana@mail.com' }],
    ['long name', { name: 'a'.repeat(151), email: 'ana@mail.com' }],
    ['non-string name', { name: 123, email: 'ana@mail.com' }],
    ['missing email', { name: 'Ana' }],
    ['invalid email', { name: 'Ana', email: 'not-an-email' }],
    ['long email', { name: 'Ana', email: `${'a'.repeat(250)}@mail.com` }],
  ])('rejects %s', async (_, payload) => {
    expect(await errorsOf(CreateUserDto, payload)).not.toHaveLength(0);
  });

  it('rejects database-managed fields', async () => {
    const errors = await errorsOf(CreateUserDto, {
      name: 'Ana',
      email: 'ana@mail.com',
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
