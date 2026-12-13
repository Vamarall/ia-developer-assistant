import 'reflect-metadata';
import { ListProjectsDto } from '../contexts/list/list-projects.dto.js';
import { errorsOf, validate } from '../../../../test/helpers/validation.js';

describe('ListProjectsDto', () => {
  it('defaults to page 1 and limit 20', async () => {
    expect(await validate(ListProjectsDto, {}, 'query')).toMatchObject({
      page: 1,
      limit: 20,
    });
  });

  it('converts query strings to numbers', async () => {
    expect(
      await validate(ListProjectsDto, { page: '2', limit: '100' }, 'query'),
    ).toMatchObject({ page: 2, limit: 100 });
  });

  it.each([
    ['page 0', { page: '0' }],
    ['limit 0', { limit: '0' }],
    ['limit over 100', { limit: '101' }],
    ['non-integer page', { page: '1.5' }],
    ['unknown parameter', { ownerId: 'x' }],
  ])('rejects %s', async (_, query) => {
    expect(await errorsOf(ListProjectsDto, query, 'query')).not.toHaveLength(0);
  });
});
