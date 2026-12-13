import 'reflect-metadata';
import { CreateProjectDto } from '../contexts/create/create-project.dto.js';
import { errorsOf, validate } from '../../../../test/helpers/validation.js';

describe('CreateProjectDto', () => {
  it.each([
    ['only name', { name: 'API' }],
    ['all fields', { name: 'API', description: 'd', context: 'c' }],
    ['null optional fields', { name: 'API', description: null, context: null }],
    ['name at 100 chars', { name: 'x'.repeat(100) }],
    ['context at 10000 chars', { name: 'API', context: 'x'.repeat(10_000) }],
  ])('accepts %s', async (_, payload) => {
    expect(await errorsOf(CreateProjectDto, payload)).toHaveLength(0);
  });

  it.each([
    ['missing name', {}],
    ['empty name', { name: '' }],
    ['whitespace-only name', { name: '   ' }],
    ['non-string name', { name: 42 }],
    ['name over 100 chars', { name: 'x'.repeat(101) }],
    [
      'description over 500 chars',
      { name: 'API', description: 'x'.repeat(501) },
    ],
    ['context over 10000 chars', { name: 'API', context: 'x'.repeat(10_001) }],
    ['ownerId (mass assignment)', { name: 'API', ownerId: 'someone-else' }],
    ['id', { name: 'API', id: 'chosen-id' }],
  ])('rejects %s', async (_, payload) => {
    expect(await errorsOf(CreateProjectDto, payload)).not.toHaveLength(0);
  });

  it('trims name and description but keeps context as sent', async () => {
    const dto = await validate(CreateProjectDto, {
      name: '  API ',
      description: ' d ',
      context: '  indented\n',
    });
    expect(dto).toMatchObject({
      name: 'API',
      description: 'd',
      context: '  indented\n',
    });
  });
});
