import { describe, it, expect, vi, afterEach } from 'vitest';
import { shouldEnable3DHero } from './webglSupport';

describe('shouldEnable3DHero', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('returns false when prefers-reduced-motion is true', () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    expect(shouldEnable3DHero(true)).toBe(false);
  });

  it('returns false when WebGL context is unavailable', () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    vi.stubGlobal('navigator', {});
    vi.stubGlobal('document', {
      createElement: () => ({ getContext: () => null }),
    });
    expect(shouldEnable3DHero(false)).toBe(false);
  });

  it('returns true on desktop when reduced motion is false and WebGL2 is available', () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: false }) });
    vi.stubGlobal('navigator', { hardwareConcurrency: 8 });
    vi.stubGlobal('document', {
      createElement: () => ({
        getContext: (type) => (type === 'webgl2' ? {} : null),
      }),
    });
    expect(shouldEnable3DHero(false)).toBe(true);
  });

  it('returns false on slow mobile (small screen + low hardwareConcurrency)', () => {
    vi.stubGlobal('window', { matchMedia: () => ({ matches: true }) });
    vi.stubGlobal('navigator', { hardwareConcurrency: 2 });
    vi.stubGlobal('document', {
      createElement: () => ({ getContext: () => ({}) }),
    });
    expect(shouldEnable3DHero(false)).toBe(false);
  });
});
