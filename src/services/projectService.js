import { fetchRepositories } from './githubService';
import { fetchMetadataForRepos } from './repositoryMetadataService';
import { accentColourForLanguage, deriveTag, rawRepoFileUrl } from '../utils/githubMapper';
import { pinnedProjects, portfolioData, projectOverrides } from '../data/portfolioData';
import { GITHUB_RAW_BASE, GITHUB_USERNAME } from '../config/github';
import { createCache } from '../utils/cache';

const pinnedCache = createCache({ ttl: 5 * 60 * 1000 });

export function clearPinnedCache() {
  pinnedCache.clear();
}

/**
 * Fetches the ordered list of GitHub profile pinned repo names from
 * `public/pinned-repos.json` (kept synced via GitHub Actions GraphQL).
 *
 * @returns {Promise<string[]|null>}
 */
async function fetchPinnedRepoNames() {
  const cached = pinnedCache.get('pinned');
  if (cached !== undefined) return cached;

  const urls = [
    `${GITHUB_RAW_BASE}/${encodeURIComponent(GITHUB_USERNAME)}/Portfolio/main/public/pinned-repos.json`,
    `${import.meta.env.BASE_URL}pinned-repos.json`,
  ];

  for (const url of urls) {
    try {
      const response = await fetch(url);
      if (!response.ok) continue;
      const data = await response.json();
      if (Array.isArray(data)) {
        const names = data.filter((item) => typeof item === 'string' && item.trim().length > 0);
        pinnedCache.set('pinned', names);
        return names;
      }
    } catch {
      // Try next fallback URL.
    }
  }

  return null;
}

/**
 * @typedef {object} Project
 * @property {number|string} id
 * @property {string} title
 * @property {string|null} description
 * @property {string|null} image
 * @property {string|null} category
 * @property {string[]} technologies
 * @property {string} github
 * @property {string|null} live
 * @property {number} stars
 * @property {number} forks
 * @property {string|null} language
 * @property {string} updatedAt
 * @property {boolean} featured
 * @property {number} priority
 * @property {string} tag
 * @property {string} color
 * @property {string|null}  summary       – Short description (from README or portfolio.json)
 * @property {string[]}    features      – Bullet-point features from README
 * @property {string[]}    techStack     – Tech stack items from README
 * @property {string|null} architecture  – Architecture notes from README
 * @property {string|null} readme        – Full raw README text (loaded lazily)
 * @property {string|null} previewImage  – Auto-discovered preview image URL
 * @property {string}      repoName      – Repository name (for lazy README fetch)
 * @property {string}      defaultBranch – Default branch (for lazy README fetch)
 * @property {string[]}    extraLanguages – Curated extra languages/tech appended to
 *                              the GitHub-detected breakdown (never removes existing)
 */

// ---------------------------------------------------------------------------
// Merge helpers
// ---------------------------------------------------------------------------

/**
 * Merges optional `portfolio.json` metadata into a Project object.
 *
 * @param {import('./githubService').GitHubRepo} repo
 * @param {import('./repositoryMetadataService').PortfolioMetadata|null} metadata
 * @returns {Project}
 */
function mergeMetadata(repo, metadata, pinnedIndexMap = null) {
  const topics = repo.topics ?? [];
  const pinIndex = pinnedIndexMap ? pinnedIndexMap.get(repo.name.toLowerCase()) : undefined;
  // Prefer GitHub profile pinnedItems (from pinned-repos.json) when available;
  // otherwise fall back to `featured`/`portfolio` repo topics.
  const isPinned = pinnedIndexMap
    ? pinIndex !== undefined
    : topics.includes('featured') || topics.includes('portfolio');

  const project = {
    id: repo.id,
    title: repo.name,
    description: repo.description,
    image: null,
    category: null,
    technologies: [...topics],
    github: repo.html_url,
    live: repo.homepage,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    language: repo.language,
    updatedAt: repo.updated_at,
    featured: isPinned,
    priority: isPinned ? (pinIndex ?? 1) : 99,
    tag: deriveTag(topics, repo.language),
    color: accentColourForLanguage(repo.language),
    // --- New fields ---
    summary: repo.description,
    features: [],
    techStack: [...topics],
    architecture: null,
    readme: null,
    previewImage: null,
    repoName: repo.name,
    defaultBranch: repo.default_branch,
    extraLanguages: [],
  };

  // Local curated defaults — fallbacks used when the repo has no
  // portfolio.json. Anything set via portfolio.json below always wins over
  // these code defaults, so repo owners manage content without changing code.
  const override = projectOverrides[repo.name];
  if (override) {
    if (typeof override.summary === 'string' && !project.summary && !project.description) {
      project.summary = override.summary;
      project.description = override.summary;
    }
    if (Array.isArray(override.extraLanguages)) {
      project.extraLanguages = override.extraLanguages;
    }
  }

  if (!metadata) return project;

  if (typeof metadata.description === 'string') {
    project.description = metadata.description;
    project.summary = metadata.description;
  }

  if (typeof metadata.demo === 'string' && metadata.demo.length > 0) {
    project.live = metadata.demo;
  }

  if (typeof metadata.category === 'string' && metadata.category.length > 0) {
    project.category = metadata.category;
  }

  if (typeof metadata.priority === 'number') {
    project.priority = metadata.priority;
  }

  if (typeof metadata.featured === 'boolean') {
    project.featured = metadata.featured;
  }

  if (typeof metadata.image === 'string' && metadata.image.length > 0) {
    project.image = rawRepoFileUrl(repo.name, repo.default_branch, metadata.image);
    project.previewImage = project.image;
  }

  // No-code curated languages: portfolio.json `extraLanguages` appends to the
  // GitHub-detected breakdown without ever removing detected languages.
  if (Array.isArray(metadata.extraLanguages)) {
    project.extraLanguages = metadata.extraLanguages;
  }

  return project;
}

// ---------------------------------------------------------------------------
// Sorting
// ---------------------------------------------------------------------------

/**
 * Sorts projects: pinned repos first (`priority` ascending — pinned = 1,
 * everything else = 99), then most recently updated (`updatedAt` descending),
 * then alphabetically as a stable tiebreak.
 *
 * @param {Project[]} projects
 * @returns {Project[]}
 */
function sortProjects(projects) {
  return [...projects].sort((a, b) => {
    if (a.priority !== b.priority) return a.priority - b.priority;

    const dateA = new Date(a.updatedAt).getTime();
    const dateB = new Date(b.updatedAt).getTime();
    if (dateA !== dateB) return dateB - dateA;

    return a.title.localeCompare(b.title);
  });
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Builds the public repository catalog, excluding hidden projects.
 * @param {{ featuredOnly?: boolean }} [options]
 *
 * @returns {Promise<Project[]>}
 * @throws {Error} When the underlying GitHub API request fails.
 */
export async function getProjects({ featuredOnly = true } = {}) {
  const [repos, pinnedNames] = await Promise.all([
    fetchRepositories(),
    fetchPinnedRepoNames(),
  ]);
  const metadataMap = await fetchMetadataForRepos(repos);

  /** @type {Map<string, number>|null} */
  const pinnedIndexMap =
    Array.isArray(pinnedNames) && pinnedNames.length > 0
      ? new Map(pinnedNames.map((name, idx) => [name.toLowerCase(), idx]))
      : null;

  const merged = [];

  for (const repo of repos) {
    const metadata = metadataMap.get(repo.id) ?? null;
    const project = mergeMetadata(repo, metadata, pinnedIndexMap);

    if (metadata?.hidden || (featuredOnly && !project.featured)) continue;

    merged.push(project);
  }

  return sortProjects(merged);
}

// Use the same mapper as live results so case studies and links stay functional.
export function getPinnedProjects() {
  return pinnedProjects.map((repo) => mergeMetadata({
    ...repo,
    id: repo.name,
    html_url: `${portfolioData.personalInfo.github}/${repo.name}`,
    default_branch: 'main',
    topics: ['featured'],
  }, null));
}
