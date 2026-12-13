import 'reflect-metadata';
import { UpdateProjectDto } from '../contexts/update/update-project.dto.js';
import { errorsOf } from '../../../../test/helpers/validation.js';

describe('UpdateProjectDto', () => {
  it.each([
    // Empty bodies pass the DTO; UpdateProjectService rejects them.
    ['empty body', {}],
    ['only name', { name: 'API' }],
    ['null description (clear)', { description: null }],
    ['null context (clear)', { context: null }],
  ])('accepts %s', async (_, payload) => {
    expect(await errorsOf(UpdateProjectDto, payload)).toHaveLength(0);
  });

  it.each([
    ['null name', { name: null }],
    ['whitespace-only name', { name: '   ' }],
    ['name over 100 chars', { name: 'x'.repeat(101) }],
    ['description over 500 chars', { description: 'x'.repeat(501) }],
    ['context over 10000 chars', { context: 'x'.repeat(10_001) }],
    ['ownerId (ownership transfer)', { ownerId: 'someone-else' }],
  ])('rejects %s', async (_, payload) => {
    expect(await errorsOf(UpdateProjectDto, payload)).not.toHaveLength(0);
  });
});
