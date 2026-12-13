import 'reflect-metadata';
import { ListDocumentsDto } from '../contexts/list/list-documents.dto.js';
import { errorsOf, validate } from '../../../../test/helpers/validation.js';

describe('ListDocumentsDto', () => {
  it('defaults to page 1, limit 20', async () => {
    await expect(validate(ListDocumentsDto, {}, 'query')).resolves.toEqual({
      page: 1,
      limit: 20,
    });
  });

  it('converts query strings to numbers', async () => {
    await expect(
      validate(ListDocumentsDto, { page: '2', limit: '50' }, 'query'),
    ).resolves.toEqual({ page: 2, limit: 50 });
  });

  it.each([
    ['page 0', { page: '0' }],
    ['limit 0', { limit: '0' }],
    ['limit over 100', { limit: '101' }],
    ['non-numeric page', { page: 'abc' }],
    ['fractional limit', { limit: '1.5' }],
    ['unknown parameter', { sort: 'title' }],
  ])('rejects %s', async (_, query) => {
    expect(await errorsOf(ListDocumentsDto, query, 'query')).not.toHaveLength(
      0,
    );
  });
});
