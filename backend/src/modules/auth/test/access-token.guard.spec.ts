import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { IS_PUBLIC_KEY, Public } from '../decorators/public.decorator.js';
import {
  AccessTokenGuard,
  AuthenticatedRequest,
  extractBearerToken,
} from '../guards/access-token.guard.js';
import { AccessTokenService } from '../shared/access-token.service.js';

class OpenController {
  @Public()
  handler() {}
}
class ClosedController {
  handler() {}
}

function contextFor(
  controller: new () => { handler: () => void },
  authorization?: string,
) {
  const request = { headers: { authorization } } as AuthenticatedRequest;
  const response = { setHeader: vi.fn() };
  const context = {
    getHandler: () => controller.prototype.handler,
    getClass: () => controller,
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as unknown as ExecutionContext;
  return { context, request, response };
}

describe('AccessTokenGuard', () => {
  const user = { id: '6f1c1e9e-8a3b-4c5d-9e2f-1a2b3c4d5e6f' };
  let verify: ReturnType<typeof vi.fn>;
  let guard: AccessTokenGuard;

  beforeEach(() => {
    verify = vi.fn();
    guard = new AccessTokenGuard(new Reflector(), {
      verify,
    } as unknown as AccessTokenService);
  });

  it('lets @Public() routes through without a token', async () => {
    const { context } = contextFor(OpenController);
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(verify).not.toHaveBeenCalled();
    expect(
      Reflect.getMetadata(IS_PUBLIC_KEY, OpenController.prototype, 'handler'),
    ).toBeUndefined(); // stored on the function itself, read via getHandler()
    expect(new Reflector().get(IS_PUBLIC_KEY, context.getHandler())).toBe(true);
  });

  it('rejects a request without a token (401 + WWW-Authenticate)', async () => {
    const { context, response } = contextFor(ClosedController);
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(response.setHeader).toHaveBeenCalledWith(
      'WWW-Authenticate',
      'Bearer',
    );
  });

  it('rejects another scheme', async () => {
    const { context } = contextFor(ClosedController, 'Basic dXNlcjpwYXNz');
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(verify).not.toHaveBeenCalled();
  });

  it('rejects an invalid or expired token', async () => {
    verify.mockResolvedValue(null);
    const { context } = contextFor(ClosedController, 'Bearer bad.token.here');
    await expect(guard.canActivate(context)).rejects.toThrow(
      'Invalid or expired access token.',
    );
  });

  it('attaches the user to the request for a valid token', async () => {
    verify.mockResolvedValue(user);
    const { context, request } = contextFor(ClosedController, 'Bearer good');
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(verify).toHaveBeenCalledWith('good');
    expect(request.user).toEqual(user);
  });
});

describe('extractBearerToken', () => {
  it.each([
    [undefined, null],
    ['', null],
    ['Bearer', null],
    ['Bearer ', null],
    ['Basic abc', null],
    ['Bearer a b', null],
    ['Bearer abc', 'abc'],
    ['bearer abc', 'abc'],
  ])('%j -> %j', (header, expected) => {
    expect(extractBearerToken(header)).toBe(expected);
  });
});
