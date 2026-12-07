import 'reflect-metadata';
import { ListUsersDto } from '../contexts/list/list-users.dto.js';
import { errorsOf, validate } from '../../../../test/helpers/validation.js';

describe('ListUsersDto', () => {
  it('applies defaults when query is empty', async () => {
    expect(await validate(ListUsersDto, {}, 'query')).toEqual({
      page: 1,
      limit: 10,
    });
  });

  it('converts numeric query strings to numbers', async () => {
    const dto = await validate(
      ListUsersDto,
      { page: '2', limit: '50', search: 'ana' },
      'query',
    );
    expect(dto).toEqual({ page: 2, limit: 50, search: 'ana' });
  });

  it.each([
    ['page 0', { page: '0' }],
    ['negative page', { page: '-1' }],
    ['decimal page', { page: '1.5' }],
    ['non-numeric page', { page: 'abc' }],
    ['limit 0', { limit: '0' }],
    ['limit 101', { limit: '101' }],
    ['long search', { search: 'a'.repeat(256) }],
    ['unknown param', { sort: 'name' }],
  ])('rejects %s', async (_, query) => {
    expect(await errorsOf(ListUsersDto, query, 'query')).not.toHaveLength(0);
  });
});
