import { applyTrustProxy } from './http.config.js';

describe('applyTrustProxy', () => {
  it('trusts exactly the configured number of proxy hops', () => {
    const app = { set: vi.fn() };
    applyTrustProxy(app as never, 2);
    expect(app.set).toHaveBeenCalledWith('trust proxy', 2);
  });

  it.each([undefined, 0])(
    'keeps the Express default (socket address) for %j',
    (hops) => {
      const app = { set: vi.fn() };
      applyTrustProxy(app as never, hops);
      expect(app.set).not.toHaveBeenCalled();
    },
  );
});
