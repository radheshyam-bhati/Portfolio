import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { getProjects, clearPinnedCache } from './projectService';
import { fetchRepositories } from './githubService';
import { fetchMetadataForRepos } from './repositoryMetadataService';

// ---------------------------------------------------------------------------
// Mock the two data sources so getProjects is tested in isolation.
// ---------------------------------------------------------------------------

vi.mock('./githubService', () => ({
  fetchRepositories: vi.fn(),
}));

vi.mock('./repositoryMetadataService', () => ({
  fetchMetadataForRepos: vi.fn(),
}));

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

/**
 * Builds a minimal GitHubRepo-shaped object, overriding any field.
 * @param {Partial<import('./githubService').GitHubRepo>} [overrides]
 */
const makeRepo = (overrides = {}) => ({
  id: 1,
  name: 'test-repo',
  description: null,
  html_url: 'https://github.com/radheshyam-bhati/test-repo',
  homepage: null,
  topics: [],
  fork: false,
  archived: false,
  private: false,
  stargazers_count: 0,
  forks_count: 0,
  updated_at: '2026-01-01T00:00:00Z',
  language: 'JavaScript',
  default_branch: 'main',
  owner: { login: 'radheshyam-bhati' },
  ...overrides,
});

/** Resolves repository metadata (portfolio.json) as empty for every repo. */
function stubNoMetadata() {
  vi.mocked(fetchMetadataForRepos).mockResolvedValue(new Map());
}

// ---------------------------------------------------------------------------
// Filtering & Ordering: pinned only, sorted by priority then recently updated
// ---------------------------------------------------------------------------

describe('getProjects filtering & ordering (pinned repos only)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearPinnedCache();
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));
    stubNoMetadata();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('can list non-featured monitor projects while respecting hidden metadata', async () => {
    vi.mocked(fetchRepositories).mockResolvedValue([
      makeRepo({ id: 1, name: 'visible' }),
      makeRepo({ id: 2, name: 'hidden' }),
    ]);
    vi.mocked(fetchMetadataForRepos).mockResolvedValue(new Map([[2, { hidden: true }]]));
    expect(await getProjects()).toEqual([]);
    const catalog = await getProjects({ featuredOnly: false });
    expect(catalog.map((project) => project.repoName)).toEqual(['visible']);
  });

  it('includes only pinned (featured/portfolio topic) repos and excludes untagged repos', async () => {
    vi.mocked(fetchRepositories).mockResolvedValue([
      makeRepo({
        id: 1,
        name: 'alpha-untagged',
        topics: [],
        updated_at: '2026-07-01T00:00:00Z',
      }),
      makeRepo({
        id: 2,
        name: 'beta-featured',
        topics: ['featured'],
        updated_at: '2026-01-01T00:00:00Z',
      }),
      makeRepo({
        id: 3,
        name: 'gamma-portfolio',
        topics: ['portfolio'],
        updated_at: '2026-02-01T00:00:00Z',
      }),
    ]);

    const projects = await getProjects();

    expect(projects.map((p) => p.title)).toEqual([
      'gamma-portfolio',
      'beta-featured',
    ]);
    expect(projects.every((p) => p.featured)).toBe(true);
  });

  it('orders pinned repos by most recent update, then alphabetical tiebreak', async () => {
    vi.mocked(fetchRepositories).mockResolvedValue([
      makeRepo({
        id: 1,
        name: 'older-pin',
        topics: ['featured'],
        updated_at: '2026-01-01T00:00:00Z',
      }),
      makeRepo({
        id: 2,
        name: 'newer-pin',
        topics: ['featured'],
        updated_at: '2026-06-01T00:00:00Z',
      }),
      makeRepo({
        id: 3,
        name: 'same-date-b',
        topics: ['featured'],
        updated_at: '2026-03-01T00:00:00Z',
      }),
      makeRepo({
        id: 4,
        name: 'same-date-a',
        topics: ['featured'],
        updated_at: '2026-03-01T00:00:00Z',
      }),
    ]);

    const projects = await getProjects();

    expect(projects.map((p) => p.title)).toEqual([
      'newer-pin',
      'same-date-a',
      'same-date-b',
      'older-pin',
    ]);
  });

  it('auto-includes a repo once it becomes pinned on the next fetch', async () => {
    // First fetch: the repo is not pinned yet → excluded.
    vi.mocked(fetchRepositories).mockResolvedValueOnce([
      makeRepo({ id: 1, name: 'my-repo', topics: [], updated_at: '2026-01-01T00:00:00Z' }),
    ]);
    const before = await getProjects();
    expect(before).toEqual([]);

    // Second fetch (e.g. after the user tags it `featured` on GitHub):
    // the same repo is now pinned → appears in the list.
    vi.mocked(fetchRepositories).mockResolvedValueOnce([
      makeRepo({ id: 2, name: 'other-repo', topics: [], updated_at: '2026-07-01T00:00:00Z' }),
      makeRepo({ id: 1, name: 'my-repo', topics: ['featured'], updated_at: '2026-01-01T00:00:00Z' }),
    ]);
    const after = await getProjects();
    expect(after.map((p) => p.title)).toEqual(['my-repo']);
    expect(after[0].featured).toBe(true);
  });

  it('includes a repo pinned via portfolio.json featured: true and respects priority', async () => {
    vi.mocked(fetchRepositories).mockResolvedValue([
      makeRepo({
        id: 1,
        name: 'topic-pin',
        topics: ['featured'],
        updated_at: '2026-07-01T00:00:00Z',
      }),
      makeRepo({
        id: 2,
        name: 'json-pin-high-priority',
        topics: [],
        updated_at: '2026-01-01T00:00:00Z',
      }),
    ]);
    vi.mocked(fetchMetadataForRepos).mockResolvedValue(
      new Map([[2, { featured: true, priority: 0 }]]),
    );

    const projects = await getProjects();

    expect(projects.map((p) => p.title)).toEqual([
      'json-pin-high-priority',
      'topic-pin',
    ]);
  });

  it('excludes repos hidden or unfeatured via portfolio.json', async () => {
    vi.mocked(fetchRepositories).mockResolvedValue([
      makeRepo({ id: 1, name: 'visible', topics: ['featured'] }),
      makeRepo({ id: 2, name: 'secret', topics: ['featured'] }),
      makeRepo({ id: 3, name: 'unfeatured', topics: ['featured'] }),
    ]);
    vi.mocked(fetchMetadataForRepos).mockResolvedValue(
      new Map([
        [2, { hidden: true }],
        [3, { featured: false }],
      ]),
    );

    const projects = await getProjects();

    expect(projects.map((p) => p.title)).toEqual(['visible']);
  });

  it('uses GitHub profile pinned-repos.json order when available even without topics', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ['pin-first', 'pin-second'],
      })),
    );
    vi.mocked(fetchRepositories).mockResolvedValue([
      makeRepo({ id: 1, name: 'old-topic-unpinned', topics: ['featured'] }),
      makeRepo({ id: 2, name: 'pin-second', topics: [] }),
      makeRepo({ id: 3, name: 'pin-first', topics: [] }),
    ]);

    const projects = await getProjects();

    expect(projects.map((p) => p.title)).toEqual(['pin-first', 'pin-second']);
  });
});
