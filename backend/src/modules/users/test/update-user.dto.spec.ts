import 'reflect-metadata';
import { UpdateUserDto } from '../contexts/update/update-user.dto.js';
import { errorsOf, validate } from '../../../../test/helpers/validation.js';

describe('UpdateUserDto', () => {
  it.each([
    ['empty body', {}],
    ['only name', { name: 'Bob' }],
    ['only email', { email: 'bob@mail.com' }],
  ])('accepts %s', async (_, payload) => {
    expect(await errorsOf(UpdateUserDto, payload)).toHaveLength(0);
  });

  it.each([
    ['null name', { name: null }],
    ['null email', { email: null }],
    ['whitespace-only name', { name: '   ' }],
    ['invalid email', { email: 'nope' }],
    ['unknown property', { role: 'admin' }],
  ])('rejects %s', async (_, payload) => {
    expect(await errorsOf(UpdateUserDto, payload)).not.toHaveLength(0);
  });

  it('trims provided strings', async () => {
    expect(await validate(UpdateUserDto, { name: '  Bob ' })).toEqual({
      name: 'Bob',
    });
  });
});
