import { afterEach, describe, expect, it, vi } from 'vitest';
import { entriesAt, permalink, readSource, savedRepositories, snapshot } from './publicSource';

const project = savedRepositories([]).find((item) => item.repoName === 'Attendance-Monitor');
const path = 'backend/app/models.py';

afterEach(() => vi.unstubAllGlobals());

describe('public workspaces', () => {
  it('shares a pinned tree and permalink across all three views', () => {
    expect(entriesAt(project).map((item) => item.name)).toEqual(['backend', 'README.md']);
    expect(entriesAt(project, 'backend/app')).toContainEqual({ path, name: 'models.py', folder: false });
    expect(permalink(project, path)).toBe(
      'https://github.com/radheshyam-bhati/Attendance-Monitor/blob/1a4ee6b2fa46095a43fe7c19dfac89e229983b86/backend/app/models.py',
    );
  });

  it('rejects private, unlisted, renamed and mismatched repositories', () => {
    for (const change of [{ private: true }, { repoName: 'unknown' }, { id: 123 }, { github: 'https://example.org' }]) {
      expect(snapshot({ ...project, ...change })).toBeNull();
    }
  });

  it('never fetches an unlisted path', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    for (const file of ['.env', 'backend/app/config.py', '../README.md', '__proto__']) {
      await expect(readSource(project, file, new AbortController().signal)).rejects.toThrow('unavailable');
    }
    expect(fetch).not.toHaveBeenCalled();
  });

  it('checks each source response and omits credentials', async () => {
    const fetch = vi.fn()
      .mockResolvedValueOnce(new Response('', { status: 429 }))
      .mockResolvedValueOnce(new Response('a'.repeat(50001)))
      .mockResolvedValueOnce(new Response(new Uint8Array([0, 255])))
      .mockResolvedValueOnce(new Response('unexpected content'));
    vi.stubGlobal('fetch', fetch);
    for (const failure of ['limiting requests', 'small text', 'small text', 'reviewed revision']) {
      await expect(readSource(project, path, new AbortController().signal)).rejects.toThrow(failure);
    }
    expect(fetch).toHaveBeenCalledWith(
      expect.stringContaining('https://raw.githubusercontent.com/radheshyam-bhati/Attendance-Monitor/'),
      expect.objectContaining({ credentials: 'omit', redirect: 'error' }),
    );
  });
});
