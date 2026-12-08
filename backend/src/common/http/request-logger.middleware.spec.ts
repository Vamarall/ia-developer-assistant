import { Logger } from '@nestjs/common';
import { EventEmitter } from 'node:events';
import type { Request, Response } from 'express';
import { RequestLoggerMiddleware } from './request-logger.middleware.js';

function run(statusCode: number, originalUrl = '/auth/login?token=secret') {
  const middleware = new RequestLoggerMiddleware();
  const response = Object.assign(new EventEmitter(), { statusCode });
  const request = { method: 'POST', originalUrl, ip: '127.0.0.1' };
  const next = vi.fn();

  middleware.use(
    request as unknown as Request,
    response as unknown as Response,
    next,
  );
  return { next, finish: () => response.emit('finish') };
}

describe('RequestLoggerMiddleware', () => {
  afterEach(() => vi.restoreAllMocks());

  it('passes the request on and logs only when the response finishes', () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const { next, finish } = run(200);

    expect(next).toHaveBeenCalledOnce();
    expect(log).not.toHaveBeenCalled();
    finish();
    expect(log).toHaveBeenCalledWith(
      expect.stringMatching(/^POST \/auth\/login 200 \d+ms - 127\.0\.0\.1$/),
    );
  });

  it('never logs the query string', () => {
    const log = vi.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    run(200).finish();
    expect(log.mock.calls[0][0]).not.toContain('secret');
  });

  it('uses warn for 4xx and error for 5xx', () => {
    const warn = vi
      .spyOn(Logger.prototype, 'warn')
      .mockImplementation(() => {});
    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});

    run(401).finish();
    run(503).finish();

    expect(warn).toHaveBeenCalledWith(expect.stringContaining(' 401 '));
    expect(error).toHaveBeenCalledWith(expect.stringContaining(' 503 '));
  });
});
