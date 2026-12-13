import 'reflect-metadata';
import { CreateDocumentDto } from '../contexts/create/create-document.dto.js';
import {
  DOCUMENT_CONTENT_MAX_LENGTH,
  DOCUMENT_TITLE_MAX_LENGTH,
} from '../entities/document.entity.js';
import { errorsOf, validate } from '../../../../test/helpers/validation.js';

describe('CreateDocumentDto', () => {
  it('trims the title but keeps the content as sent', async () => {
    const dto = await validate(CreateDocumentDto, {
      title: '  Overview  ',
      content: '  indented\n',
    });
    expect(dto).toEqual({ title: 'Overview', content: '  indented\n' });
  });

  it.each([
    ['max-length title', { title: 'x'.repeat(DOCUMENT_TITLE_MAX_LENGTH) }],
    [
      'max-length content',
      { content: 'x'.repeat(DOCUMENT_CONTENT_MAX_LENGTH) },
    ],
  ])('accepts %s', async (_, override) => {
    const payload = { title: 'T', content: 'C', ...override };
    expect(await errorsOf(CreateDocumentDto, payload)).toHaveLength(0);
  });

  it.each([
    ['missing title', { content: 'C' }],
    ['missing content', { title: 'T' }],
    ['empty title', { title: '', content: 'C' }],
    ['whitespace-only title', { title: '   ', content: 'C' }],
    ['non-string title', { title: 42, content: 'C' }],
    [
      'title over 255 chars',
      { title: 'x'.repeat(DOCUMENT_TITLE_MAX_LENGTH + 1), content: 'C' },
    ],
    ['empty content', { title: 'T', content: '' }],
    ['whitespace-only content', { title: 'T', content: ' \n\t ' }],
    ['null content', { title: 'T', content: null }],
    [
      'content over the limit',
      { title: 'T', content: 'x'.repeat(DOCUMENT_CONTENT_MAX_LENGTH + 1) },
    ],
    [
      'projectId (choosing the project in the body)',
      { title: 'T', content: 'C', projectId: 'other' },
    ],
  ])('rejects %s', async (_, payload) => {
    expect(await errorsOf(CreateDocumentDto, payload)).not.toHaveLength(0);
  });
});
