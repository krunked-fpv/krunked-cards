import { afterEach, describe, expect, it, vi } from 'vitest';
import { PackManager } from '../src/assets/PackManager.ts';

// The local custom pack endpoint only exists on the Vite dev server
// (krunkedCustomPackDevPlugin, apply: 'serve'). A production build deployed
// under https://<user>.github.io/<repo-slug>/ must never request it: the
// root-absolute URL escapes the repo subpath and 404s.
describe('PackManager dev-only custom pack probe', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  function stubFetch404() {
    const fetchSpy = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) => {
      return new Response('Not Found', { status: 404 });
    });
    vi.stubGlobal('fetch', fetchSpy);
    return fetchSpy;
  }

  it('fires zero network requests in a production build', async () => {
    vi.stubEnv('DEV', false);
    const fetchSpy = stubFetch404();

    const pm = new PackManager();
    const activated = await pm.setMode('custom');

    expect(fetchSpy).not.toHaveBeenCalled();
    expect(activated).toBe(false);
    expect(pm.getMode()).toBe('builtin');
    expect(pm.hasCustomPackAvailable()).toBe(false);
  });

  it('still probes the dev server middleware in dev', async () => {
    vi.stubEnv('DEV', true);
    const fetchSpy = stubFetch404();

    const pm = new PackManager();
    const activated = await pm.setMode('custom');

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0]![0]).toBe('/__krunked_custom_pack__/manifest.json');
    expect(activated).toBe(false);
    expect(pm.getMode()).toBe('builtin');
  });
});
