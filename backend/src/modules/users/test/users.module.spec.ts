import 'reflect-metadata';
import { MODULE_METADATA } from '@nestjs/common/constants.js';
import { UsersModule } from '../users.module.js';

type Ctor = abstract new (...args: never[]) => unknown;
const meta = (target: Ctor, key: string): Ctor[] =>
  (Reflect.getMetadata(key, target) as Ctor[] | undefined) ?? [];

describe('UsersModule composition', () => {
  const contexts = meta(UsersModule, MODULE_METADATA.IMPORTS);

  it('composes the five context modules and declares nothing itself', () => {
    expect(contexts.map((m) => m.name)).toEqual([
      'CreateUserModule',
      'GetUserModule',
      'ListUsersModule',
      'UpdateUserModule',
      'DeleteUserModule',
    ]);
    expect(meta(UsersModule, MODULE_METADATA.CONTROLLERS)).toHaveLength(0);
    expect(meta(UsersModule, MODULE_METADATA.PROVIDERS)).toHaveLength(0);
  });

  it('registers each controller and provider exactly once', () => {
    const controllers = contexts.flatMap((m) =>
      meta(m, MODULE_METADATA.CONTROLLERS),
    );
    const providers = contexts.flatMap((m) =>
      meta(m, MODULE_METADATA.PROVIDERS),
    );
    expect(controllers).toHaveLength(5);
    expect(providers).toHaveLength(5);
    expect(new Set(controllers).size).toBe(5);
    expect(new Set(providers).size).toBe(5);
  });
});
