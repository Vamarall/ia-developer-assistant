import 'reflect-metadata';
import { UpdateDocumentDto } from '../contexts/update/update-document.dto.js';
import { DOCUMENT_TITLE_MAX_LENGTH } from '../entities/document.entity.js';
import { errorsOf } from '../../../../test/helpers/validation.js';

describe('UpdateDocumentDto', () => {
  it.each([
    // Empty bodies pass the DTO; UpdateDocumentService rejects them.
    ['empty body', {}],
    ['only title', { title: 'New' }],
    ['only content', { content: 'New body' }],
    ['both fields', { title: 'New', content: 'New body' }],
  ])('accepts %s', async (_, payload) => {
    expect(await errorsOf(UpdateDocumentDto, payload)).toHaveLength(0);
  });

  it.each([
    ['null title', { title: null }],
    ['null content', { content: null }],
    ['whitespace-only title', { title: '   ' }],
    ['whitespace-only content', { content: '\n\n' }],
    [
      'title over 255 chars',
      { title: 'x'.repeat(DOCUMENT_TITLE_MAX_LENGTH + 1) },
    ],
    ['projectId (moving the document)', { projectId: 'other' }],
    ['projectId with a valid field', { title: 'New', projectId: 'other' }],
    ['id', { id: 'other' }],
  ])('rejects %s', async (_, payload) => {
    expect(await errorsOf(UpdateDocumentDto, payload)).not.toHaveLength(0);
  });
});
