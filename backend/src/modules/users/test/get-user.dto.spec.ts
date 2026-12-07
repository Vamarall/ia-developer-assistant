import 'reflect-metadata';
import { GetUserDto } from '../contexts/get/get-user.dto.js';
import { errorsOf } from '../../../../test/helpers/validation.js';

describe('GetUserDto', () => {
  it('accepts a valid UUID', async () => {
    const params = { id: '6f1c1e9e-8a3b-4c5d-9e2f-1a2b3c4d5e6f' };
    expect(await errorsOf(GetUserDto, params, 'param')).toHaveLength(0);
  });

  it.each(['123', 'not-a-uuid', ''])('rejects id "%s"', async (id) => {
    expect(await errorsOf(GetUserDto, { id }, 'param')).not.toHaveLength(0);
  });
});
